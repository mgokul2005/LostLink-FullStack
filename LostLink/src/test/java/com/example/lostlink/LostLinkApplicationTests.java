package com.example.lostlink;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import com.example.lostlink.security.TokenService;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:lostlink;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "gemini.api-key=",
        "cloudinary.cloud-name=",
        "cloudinary.api-key=",
        "cloudinary.api-secret=",
        "spring.mail.username=",
        "spring.mail.password=",
        "app.token-secret=lostlink-test-signing-secret-with-at-least-32-bytes",
        "app.admin-email=admin@lostlink.com",
        "app.admin-password=Test@1234"
})
@AutoConfigureMockMvc
class LostLinkApplicationTests {

    private static final Pattern TOKEN = Pattern.compile("\"token\":\"([^\"]+)\"");

    @Autowired
    private MockMvc mockMvc;

    @Test
    void contextLoads() {
    }

    @Test
    void tokenSigningSecretMustBeLongEnough() {
        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> new TokenService("too-short", 24));

        assertTrue(error.getMessage().contains("APP_TOKEN_SECRET"));
    }

    private String loginAs(String email, String password) throws Exception {
        String body = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        Matcher matcher = TOKEN.matcher(body);
        matcher.find();
        return matcher.group(1);
    }

    @Test
    void protectedEndpointsNeedLogin() throws Exception {
        mockMvc.perform(post("/api/items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itemName\":\"Bag\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/claims"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/items"))
                .andExpect(status().isOk());
    }

    @Test
    void registerLoginReportAndClaimFlow() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Asha\",\"email\":\"asha@example.com\",\"password\":\"secret1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("USER"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"asha@example.com\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());

        String token = loginAs("asha@example.com", "secret1");

        mockMvc.perform(post("/api/items")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itemName\":\"Red bag\",\"description\":\"Red backpack\","
                                + "\"category\":\"Bags\",\"location\":\"Bus stand\",\"itemType\":\"lost\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemType").value("LOST"))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.reportedBy").doesNotExist());

        mockMvc.perform(get("/api/items"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].reportedBy").doesNotExist());

        mockMvc.perform(get("/api/items/stats"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("\"lost\":")));

        // a normal user cannot read the admin claim list
        mockMvc.perform(get("/api/claims").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void unavailableIntegrationsReturnServiceUnavailable() throws Exception {
        String admin = "Bearer " + loginAs("admin@lostlink.com", "Test@1234");

        mockMvc.perform(post("/api/matches/suggest")
                        .header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"lostDescription":"red bag","foundDescription":"red bag"}
                                """))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message", containsString("GEMINI_API_KEY")));

        mockMvc.perform(multipart("/api/images/upload")
                        .file(new MockMultipartFile(
                                "file", "item.png", "image/png", new byte[]{1}))
                        .header("Authorization", admin))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message", containsString("CLOUDINARY_API_KEY")));

        mockMvc.perform(post("/api/notifications/claim")
                        .header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"person@example.com","itemName":"bag","status":"APPROVED"}
                                """))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message", containsString("MAIL_USERNAME")));
    }
}
