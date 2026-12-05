package ua.cdu.edu.fotius.fspm.valorant.rank.infrastructure.rest;

import io.micronaut.http.HttpResponse;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.serde.annotation.Serdeable;

@Controller("/api/v1")
public class HealthController {
    @Serdeable
    public record HealthStatus(String status) {}

    @Get("/health")
    public HttpResponse<HealthStatus> health() {
        return HttpResponse.ok(new HealthStatus("UP")).header("Cache-Control", "no-store");
    }
}
