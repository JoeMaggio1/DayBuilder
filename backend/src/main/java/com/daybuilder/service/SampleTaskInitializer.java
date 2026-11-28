
package com.daybuilder.service;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class SampleTaskInitializer implements CommandLineRunner {

    @Override
    public void run(String... args) {
        // Sample tasks are no longer created automatically.
        // Each user creates their own tasks after signing in.
    }
}
