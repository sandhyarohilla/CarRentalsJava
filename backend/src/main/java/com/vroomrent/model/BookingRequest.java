package com.vroomrent.model;

public class BookingRequest {
    private String id;
    private String createdAt;

    private String carId;
    private String fullName;
    private String phone;
    private String email;
    private String pickupLocation;

    private String pickupDate; // ISO string from client
    private String returnDate; // ISO string from client

    private int days;
    private long total;

    public BookingRequest() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getCarId() { return carId; }
    public void setCarId(String carId) { this.carId = carId; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPickupLocation() { return pickupLocation; }
    public void setPickupLocation(String pickupLocation) { this.pickupLocation = pickupLocation; }

    public String getPickupDate() { return pickupDate; }
    public void setPickupDate(String pickupDate) { this.pickupDate = pickupDate; }

    public String getReturnDate() { return returnDate; }
    public void setReturnDate(String returnDate) { this.returnDate = returnDate; }

    public int getDays() { return days; }
    public void setDays(int days) { this.days = days; }

    public long getTotal() { return total; }
    public void setTotal(long total) { this.total = total; }
}
