package ua.cdu.edu.fotius.fspm.valorant.analytics.infrastructure.rest;

import io.micronaut.http.HttpResponse;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.serde.annotation.Serdeable;
import io.micronaut.scheduling.TaskExecutors;
import io.micronaut.scheduling.annotation.ExecuteOn;

import javax.sql.DataSource;
import java.sql.SQLException;

@Controller("/api/v1")
public class HealthController {
    @Serdeable
    public record HealthStatus(String status) {}

    private final DataSource dataSource;

    public HealthController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @ExecuteOn(TaskExecutors.BLOCKING)
    @Get("/health")
    public HttpResponse<HealthStatus> health() {
        try (var connection = dataSource.getConnection()) {
            if (connection.isValid(2)) {
                return HttpResponse.ok(new HealthStatus("UP")).header("Cache-Control", "no-store");
            }
        } catch (SQLException ignored) {
            // Do not expose DB endpoints, credentials, or exception details in a public probe.
        }
        return HttpResponse.<HealthStatus>status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(new HealthStatus("DOWN"))
                .header("Cache-Control", "no-store");
    }
}
