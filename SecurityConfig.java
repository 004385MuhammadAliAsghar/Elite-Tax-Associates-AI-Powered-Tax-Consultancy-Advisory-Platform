
package com.elitetaxassociates.backend.config;

import com.elitetaxassociates.backend.service.AdminDetailsService;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
public class SecurityConfig {

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration) throws Exception {

        return configuration.getAuthenticationManager();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider(
            AdminDetailsService adminDetailsService,
            PasswordEncoder passwordEncoder) {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(adminDetailsService);

        provider.setPasswordEncoder(passwordEncoder);

        return provider;
    }

    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public CookieCsrfTokenRepository csrfTokenRepository() {

        CookieCsrfTokenRepository repository =
                CookieCsrfTokenRepository.withHttpOnlyFalse();

        repository.setHeaderName("X-XSRF-TOKEN");

        return repository;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CookieCsrfTokenRepository csrfTokenRepository,
            SecurityContextRepository securityContextRepository,
            CorsConfigurationSource corsConfigurationSource)
            throws Exception {

        http

            // CORS configuration
            .cors(cors -> cors.configurationSource(
                    corsConfigurationSource
            ))

            // CSRF protection
            .csrf(csrf -> csrf
                    .csrfTokenRepository(csrfTokenRepository)
                    .csrfTokenRequestHandler(
                            new CsrfTokenRequestAttributeHandler()
                    )
            )

            // Session-based authentication
            .securityContext(context -> context
                    .securityContextRepository(securityContextRepository)
            )

            // Authorization rules
            .authorizeHttpRequests(auth -> auth

                    // Public health endpoint
                    .requestMatchers(
                            HttpMethod.GET,
                            "/api/health"
                    ).permitAll()

                    // Public CSRF token endpoint
                    .requestMatchers(
                            HttpMethod.GET,
                            "/api/auth/csrf"
                    ).permitAll()

                    // Public administrator login endpoint
                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/auth/login"
                    ).permitAll()

                    // Public inquiry submission
                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/inquiries"
                    ).permitAll()

                    // Authenticated administrator account endpoints
                    .requestMatchers(
                            HttpMethod.GET,
                            "/api/auth/me"
                    ).authenticated()

                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/auth/change-password"
                    ).authenticated()

                    .requestMatchers(
                            HttpMethod.POST,
                            "/api/auth/logout"
                    ).authenticated()

                    // All inquiry management endpoints are admin-only
                    .requestMatchers(
                            "/api/inquiries/**"
                    ).hasRole("ADMIN")

                    .requestMatchers(HttpMethod.POST, "/api/ai/chat").permitAll()
                    // All remaining endpoints require authentication
                    .anyRequest().authenticated()
            )

            // Disable HTTP Basic authentication
            .httpBasic(AbstractHttpConfigurer::disable)

            // Disable default Spring login page
            .formLogin(AbstractHttpConfigurer::disable)

            // Session logout configuration
            .logout(logout -> logout
                    .logoutUrl("/api/auth/logout")
                    .invalidateHttpSession(true)
                    .deleteCookies("JSESSIONID", "XSRF-TOKEN")
                    .logoutSuccessHandler((request, response, authentication) ->
                            response.setStatus(204)
                    )
            );

        return http.build();
    }
}
