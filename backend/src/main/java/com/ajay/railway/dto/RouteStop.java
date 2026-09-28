package com.ajay.railway.dto;

public class RouteStop {

    private int sequence;
    private String code;
    private String name;

    private double lat;
    private double lng;

    // Timetable
    private String scheduledArrival;
    private String scheduledDeparture;

    // Live / updated time
    private String actualArrival;
    private String actualDeparture;

    // Delay
    private Integer delayArrival;
    private Integer delayDeparture;

    // Station information
    private String platform;
    private Double distance;

    // Live status
    private String status;
    private boolean isHalt;

    public int getSequence() {
        return sequence;
    }

    public void setSequence(int sequence) {
        this.sequence = sequence;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public double getLat() {
        return lat;
    }

    public void setLat(double lat) {
        this.lat = lat;
    }

    public double getLng() {
        return lng;
    }

    public void setLng(double lng) {
        this.lng = lng;
    }

    public String getScheduledArrival() {
        return scheduledArrival;
    }

    public void setScheduledArrival(String scheduledArrival) {
        this.scheduledArrival = scheduledArrival;
    }

    public String getScheduledDeparture() {
        return scheduledDeparture;
    }

    public void setScheduledDeparture(String scheduledDeparture) {
        this.scheduledDeparture = scheduledDeparture;
    }

    public String getActualArrival() {
        return actualArrival;
    }

    public void setActualArrival(String actualArrival) {
        this.actualArrival = actualArrival;
    }

    public String getActualDeparture() {
        return actualDeparture;
    }

    public void setActualDeparture(String actualDeparture) {
        this.actualDeparture = actualDeparture;
    }

    public Integer getDelayArrival() {
        return delayArrival;
    }

    public void setDelayArrival(Integer delayArrival) {
        this.delayArrival = delayArrival;
    }

    public Integer getDelayDeparture() {
        return delayDeparture;
    }

    public void setDelayDeparture(Integer delayDeparture) {
        this.delayDeparture = delayDeparture;
    }

    public String getPlatform() {
        return platform;
    }

    public void setPlatform(String platform) {
        this.platform = platform;
    }

    public Double getDistance() {
        return distance;
    }

    public void setDistance(Double distance) {
        this.distance = distance;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public boolean isHalt() {
        return isHalt;
    }

    public void setHalt(boolean halt) {
        isHalt = halt;
    }
}