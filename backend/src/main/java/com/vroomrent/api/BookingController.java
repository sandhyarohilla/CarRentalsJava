package com.vroomrent.api;

import com.vroomrent.model.BookingRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final List<BookingRequest> inMemory = new ArrayList<>();

    @PostMapping
    public ResponseEntity<?> create(@RequestBody BookingRequest req){
        if(req == null || req.getCarId() == null || req.getFullName() == null){
            return ResponseEntity.badRequest().body("Invalid request");
        }
        req.setId(UUID.randomUUID().toString());
        req.setCreatedAt(OffsetDateTime.now().toString());
        inMemory.add(req);
        return ResponseEntity.ok(req);
    }

    @GetMapping
    public List<BookingRequest> list(){
        return inMemory;
    }
}
