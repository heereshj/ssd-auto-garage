package org.auto.garage.dto.auth;

public record LoginResponse(
        String token,
        UserInfo user
) {
    public record UserInfo(
            Long id,
            String username,
            String email,
            String role,
            Long garageId,
            String garageName
    ) {}
}
