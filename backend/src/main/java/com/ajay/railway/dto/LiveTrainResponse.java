package com.ajay.railway.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class LiveTrainResponse {

    private boolean success;
        private Object data;

            public boolean isSuccess() {
                    return success;
                        }

                            public void setSuccess(boolean success) {
                                    this.success = success;
                                        }

                                            public Object getData() {
                                                    return data;
                                                        }

                                                            public void setData(Object data) {
                                                                    this.data = data;
                                                                        }
                                                                        }