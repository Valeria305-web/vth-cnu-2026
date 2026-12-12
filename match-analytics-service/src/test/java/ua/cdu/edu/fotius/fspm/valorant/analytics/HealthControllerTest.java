package ua.cdu.edu.fotius.fspm.valorant.analytics;

import io.micronaut.http.HttpRequest;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.client.HttpClient;
import io.micronaut.http.client.annotation.Client;
import io.micronaut.test.extensions.junit5.annotation.MicronautTest;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

@MicronautTest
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
    @Test
    void healthReturns503WhenDatabaseConnectionFails() throws Exception {
        var source = org.mockito.Mockito.mock(javax.sql.DataSource.class);
        org.mockito.Mockito.when(source.getConnection())
                .thenThrow(new java.sql.SQLException("simulated database failure"));
        var response = new ua.cdu.edu.fotius.fspm.valorant.analytics.infrastructure.rest.HealthController(source).health();
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatus());
        assertEquals("DOWN", response.body().status());
        assertEquals("no-store", response.getHeaders().get("Cache-Control"));
    }

    @Test
    void healthReturns503WhenConnectionIsInvalid() throws Exception {
        var source = org.mockito.Mockito.mock(javax.sql.DataSource.class);
        var connection = org.mockito.Mockito.mock(java.sql.Connection.class);
        org.mockito.Mockito.when(source.getConnection()).thenReturn(connection);
        org.mockito.Mockito.when(connection.isValid(2)).thenReturn(false);
        var response = new ua.cdu.edu.fotius.fspm.valorant.analytics.infrastructure.rest.HealthController(source).health();
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatus());
        assertEquals("DOWN", response.body().status());
        org.mockito.Mockito.verify(connection).close();
    }
}
