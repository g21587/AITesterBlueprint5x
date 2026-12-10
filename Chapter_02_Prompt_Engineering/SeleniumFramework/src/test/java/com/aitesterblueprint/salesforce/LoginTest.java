package com.aitesterblueprint.salesforce;

import io.qameta.allure.Epic;
import io.qameta.allure.Feature;
import io.qameta.allure.Severity;
import io.qameta.allure.SeverityLevel;
import io.qameta.allure.Story;
import io.qameta.allure.testng.AllureTestNg;
import java.time.Duration;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.WebDriverException;
import org.testng.Assert;
import org.testng.SkipException;
import org.testng.annotations.AfterMethod;
import org.testng.annotations.BeforeMethod;
import org.testng.annotations.BeforeTest;
import org.testng.annotations.DataProvider;
import org.testng.annotations.Listeners;
import org.testng.annotations.Test;

@Listeners(AllureTestNg.class)
@Epic("Salesforce")
@Feature("Login")
public class LoginTest {
    private static final String LOGIN_URL = "https://login.salesforce.com/?login=1&locale=in";
    private static final Duration WAIT_TIMEOUT = Duration.ofSeconds(20);

    private WebDriver driver;
    private LoginPage loginPage;
    private boolean authenticationTestsEnabled;

    @BeforeTest(alwaysRun = true)
    public void readAuthenticationTestSwitch() {
        authenticationTestsEnabled =
                Boolean.parseBoolean(System.getenv().getOrDefault("SF_RUN_AUTH_TESTS", "false"));
    }

    @BeforeMethod(alwaysRun = true)
    public void setUp() {
        ChromeOptions options = new ChromeOptions();
        options.addArguments("--window-size=1440,1000");
        options.addArguments("--disable-notifications");
        try {
            driver = new ChromeDriver(options);
            driver.manage().timeouts().implicitlyWait(Duration.ZERO);
            loginPage = new LoginPage(driver, WAIT_TIMEOUT);
            loginPage.open(LOGIN_URL);
        } catch (WebDriverException exception) {
            if (driver != null) {
                driver.quit();
                driver = null;
            }
            throw new IllegalStateException("Unable to start headed Chrome or open Salesforce login.", exception);
        }
    }

    @AfterMethod(alwaysRun = true)
    public void tearDown() {
        if (driver != null) {
            try {
                driver.quit();
            } catch (WebDriverException exception) {
                throw new IllegalStateException("Unable to close the Chrome session.", exception);
            } finally {
                driver = null;
            }
        }
    }

    @DataProvider(name = "emailValidationCases")
    public Object[][] emailValidationCases() {
        return new Object[][] {
            {"qa.user@example.test", true},
            {"not-an-email", false}
        };
    }

    @Test(dataProvider = "emailValidationCases")
    @Story("Email field validation")
    @Severity(SeverityLevel.NORMAL)
    public void validatesEmailFormatBeforeSubmission(String email, boolean expectedValidity) {
        loginPage.enterEmail(email);
        Assert.assertEquals(loginPage.isEmailValid(), expectedValidity);
    }

    @Test
    @Story("Remember Me")
    @Severity(SeverityLevel.MINOR)
    public void rememberMeCanBeToggled() {
        boolean initialState = loginPage.isRememberMeSelected();
        loginPage.toggleRememberMe();
        Assert.assertEquals(loginPage.isRememberMeSelected(), !initialState);
    }

    @Test
    @Story("Valid credentials")
    @Severity(SeverityLevel.CRITICAL)
    public void configuredValidCredentialsCanAuthenticate() {
        requireAuthenticationTestEnabled();
        String email = requiredEnvironmentValue("SF_USERNAME");
        String password = requiredEnvironmentValue("SF_PASSWORD");
        String expectedUrlPrefix = requiredEnvironmentValue("SF_SUCCESS_URL_PREFIX");

        loginPage.submitCredentials(email, password);
        boolean reachedExpectedDestination = new org.openqa.selenium.support.ui.WebDriverWait(driver, WAIT_TIMEOUT)
                .until(currentDriver -> currentDriver.getCurrentUrl().startsWith(expectedUrlPrefix));
        Assert.assertTrue(reachedExpectedDestination, "Login did not reach the configured success URL.");
    }

    @Test
    @Story("Invalid credentials")
    @Severity(SeverityLevel.CRITICAL)
    public void configuredInvalidCredentialsShowExpectedError() {
        requireAuthenticationTestEnabled();
        String email = requiredEnvironmentValue("SF_INVALID_USERNAME");
        String password = requiredEnvironmentValue("SF_INVALID_PASSWORD");
        String expectedError = requiredEnvironmentValue("SF_AUTH_ERROR_TEXT");

        loginPage.submitCredentials(email, password);
        String actualError = loginPage.waitForAuthenticationError();
        Assert.assertTrue(actualError.contains(expectedError), "Authentication error did not match configured text.");
    }

    private void requireAuthenticationTestEnabled() {
        if (!authenticationTestsEnabled) {
            throw new SkipException("Set SF_RUN_AUTH_TESTS=true to enable remote Salesforce authentication tests.");
        }
    }

    private String requiredEnvironmentValue(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new SkipException("Set " + name + " to enable this configured authentication test.");
        }
        return value;
    }
}
