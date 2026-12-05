package ua.cdu.edu.fotius.fspm.valorant.rank;

import io.micronaut.context.annotation.Property;
import io.micronaut.http.HttpRequest;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.client.HttpClient;
import io.micronaut.http.client.annotation.Client;
import io.micronaut.test.extensions.junit5.annotation.MicronautTest;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

@MicronautTest
@Property(name = "micronaut.server.port", value = "-1")
class HealthControllerTest {
    @Inject
    @Client("/")
    HttpClient client;

    @Test
    void healthReturns200AndUpWithoutAuthentication() {
        var response = client.toBlocking().exchange(HttpRequest.GET("/api/v1/health"), String.class);
        assertEquals(HttpStatus.OK, response.getStatus());
        assertEquals("{\"status\":\"UP\"}", response.body());
    }
}
