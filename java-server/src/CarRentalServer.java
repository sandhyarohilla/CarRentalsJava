import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.SimpleDateFormat;
import java.util.*;

public class CarRentalServer {
    private static final int PORT = Integer.parseInt(
            System.getProperty("PORT",
                    System.getenv().getOrDefault("PORT", "8080"))
    );
    private static final Path STATIC_DIR = Paths.get("static");

    private static final List<String> BOOKINGS = Collections.synchronizedList(new ArrayList<>());

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);

        server.createContext("/api/bookings", new BookingHandler());
        server.createContext("/", new StaticHandler());

        server.setExecutor(null);
        System.out.println("CarRentalServer running at http://localhost:" + PORT);
        server.start();
    }

    static class BookingHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange ex) throws IOException {
            String method = ex.getRequestMethod();
            ex.getResponseHeaders().add("Content-Type", "application/json; charset=utf-8");

            if ("OPTIONS".equalsIgnoreCase(method)) {
                // Basic CORS preflight support
                addCors(ex);
                ex.sendResponseHeaders(204, -1);
                return;
            }

            if ("GET".equalsIgnoreCase(method)) {
                addCors(ex);
                String json = "[" + String.join(",", BOOKINGS) + "]";
                byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
                ex.sendResponseHeaders(200, bytes.length);
                try (OutputStream os = ex.getResponseBody()) { os.write(bytes); }
                return;
            }

            if ("POST".equalsIgnoreCase(method)) {
                addCors(ex);
                String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8).trim();
                if (body.isEmpty()) {
                    sendText(ex, 400, "{\"error\":\"Empty body\"}");
                    return;
                }
                String id = UUID.randomUUID().toString();
                String createdAt = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX").format(new Date());

                String merged;
                if (body.endsWith("}")) {
                    merged = body.substring(0, body.length() - 1)
                            + ",\"id\":\"" + escapeJson(id) + "\""
                            + ",\"createdAt\":\"" + escapeJson(createdAt) + "\"}";
                } else {
                    // Fallback minimal object
                    merged = "{\"id\":\"" + escapeJson(id) + "\",\"createdAt\":\"" + escapeJson(createdAt) + "\"}";
                }

                BOOKINGS.add(merged);
                byte[] bytes = merged.getBytes(StandardCharsets.UTF_8);
                ex.sendResponseHeaders(200, bytes.length);
                try (OutputStream os = ex.getResponseBody()) { os.write(bytes); }
                return;
            }

            sendText(ex, 405, "{\"error\":\"Method not allowed\"}");
        }

        private static void addCors(HttpExchange ex) {
            ex.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
            ex.getResponseHeaders().add("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
            ex.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type");
        }

        private static void sendText(HttpExchange ex, int code, String text) throws IOException {
            byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
            ex.sendResponseHeaders(code, bytes.length);
            try (OutputStream os = ex.getResponseBody()) { os.write(bytes); }
        }

        private static String escapeJson(String s) {
            return s.replace("\\", "\\\\").replace("\"", "\\\"");
        }
    }

    static class StaticHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange ex) throws IOException {
            String path = ex.getRequestURI().getPath();
            if (path.equals("/")) path = "/index.html";

            Path file = STATIC_DIR.resolve(path.substring(1)).normalize();
            if (!file.startsWith(STATIC_DIR)) {
                send404(ex);
                return;
            }

            if (!Files.exists(file) || Files.isDirectory(file)) {
                send404(ex);
                return;
            }

            String contentType = contentTypeFor(file.toString());
            ex.getResponseHeaders().add("Content-Type", contentType);
            byte[] bytes = Files.readAllBytes(file);
            ex.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = ex.getResponseBody()) { os.write(bytes); }
        }

        private static void send404(HttpExchange ex) throws IOException {
            String text = "Not Found";
            ex.sendResponseHeaders(404, text.length());
            try (OutputStream os = ex.getResponseBody()) { os.write(text.getBytes(StandardCharsets.UTF_8)); }
        }

        private static String contentTypeFor(String filename) {
            if (filename.endsWith(".html")) return "text/html; charset=utf-8";
            if (filename.endsWith(".css")) return "text/css; charset=utf-8";
            if (filename.endsWith(".js")) return "application/javascript; charset=utf-8";
            if (filename.endsWith(".png")) return "image/png";
            if (filename.endsWith(".jpg") || filename.endsWith(".jpeg")) return "image/jpeg";
            if (filename.endsWith(".svg")) return "image/svg+xml";
            return "application/octet-stream";
        }
    }
}
