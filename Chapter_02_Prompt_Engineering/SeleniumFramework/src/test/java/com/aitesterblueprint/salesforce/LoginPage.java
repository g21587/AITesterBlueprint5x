package com.aitesterblueprint.salesforce;

import io.qameta.allure.Step;
import java.time.Duration;
import java.util.Objects;
import org.openqa.selenium.By;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebDriverException;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.FindBy;
import org.openqa.selenium.support.PageFactory;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

public final class LoginPage {
    private static final String EMAIL_INPUT_XPATH = "//input[@id='username' and @type='email']";
    private static final String REMEMBER_ME_XPATH = "//input[@id='rememberUn' and @type='checkbox']";

    private final WebDriver driver;
    private final WebDriverWait wait;

    @FindBy(xpath = EMAIL_INPUT_XPATH)
    private WebElement emailInput;

    @FindBy(xpath = REMEMBER_ME_XPATH)
    private WebElement rememberMeCheckbox;

    @FindBy(xpath = "//input[@id='Login' and @type='submit']")
    private WebElement loginButton;

    @FindBy(xpath = "//input[@type='password']")
    private WebElement passwordInput;

    @FindBy(xpath = "//button[@type='submit' or normalize-space()='Log In']")
    private WebElement authenticationSubmitButton;

    @FindBy(xpath = "//*[@role='alert' and normalize-space(.)!='']")
    private WebElement authenticationAlert;

    public LoginPage(WebDriver driver, Duration timeout) {
        this.driver = Objects.requireNonNull(driver, "driver must not be null");
        this.wait = new WebDriverWait(driver, Objects.requireNonNull(timeout, "timeout must not be null"));
        PageFactory.initElements(driver, this);
    }

    @Step("Open Salesforce login page")
    public void open(String url) {
        try {
            driver.get(url);
            wait.until(ExpectedConditions.refreshed(
                    ExpectedConditions.visibilityOfElementLocated(By.xpath(EMAIL_INPUT_XPATH))));
        } catch (WebDriverException exception) {
            throw new IllegalStateException("Salesforce login page did not load as expected.", exception);
        }
    }

    @Step("Enter email without submitting authentication")
    public void enterEmail(String email) {
        try {
            WebElement input = wait.until(
                    ExpectedConditions.elementToBeClickable(By.xpath(EMAIL_INPUT_XPATH)));
            input.clear();
            input.sendKeys(email);
        } catch (WebDriverException exception) {
            throw new IllegalStateException("Unable to enter the email field.", exception);
        }
    }

    @Step("Check browser email-field validity")
    public boolean isEmailValid() {
        try {
            return Boolean.TRUE.equals(
                    ((JavascriptExecutor) driver).executeScript("return arguments[0].checkValidity();", emailInput));
        } catch (WebDriverException exception) {
            throw new IllegalStateException("Unable to read email-field validity.", exception);
        }
    }

    @Step("Read Remember Me state")
    public boolean isRememberMeSelected() {
        try {
            return wait.until(ExpectedConditions.visibilityOf(rememberMeCheckbox)).isSelected();
        } catch (WebDriverException exception) {
            throw new IllegalStateException("Unable to read Remember Me state.", exception);
        }
    }

    @Step("Toggle Remember Me")
    public void toggleRememberMe() {
        try {
            wait.until(ExpectedConditions.elementToBeClickable(rememberMeCheckbox)).click();
        } catch (WebDriverException exception) {
            throw new IllegalStateException("Unable to toggle Remember Me.", exception);
        }
    }

    @Step("Submit configured Salesforce credentials")
    public void submitCredentials(String email, String password) {
        enterEmail(email);
        try {
            wait.until(ExpectedConditions.elementToBeClickable(loginButton)).click();
            wait.until(ExpectedConditions.visibilityOf(passwordInput)).sendKeys(password);
            wait.until(ExpectedConditions.elementToBeClickable(authenticationSubmitButton)).click();
        } catch (WebDriverException exception) {
            throw new IllegalStateException("Salesforce credential flow did not reach its expected controls.", exception);
        }
    }

    @Step("Wait for configured Salesforce authentication error")
    public String waitForAuthenticationError() {
        try {
            return wait.until(ExpectedConditions.visibilityOf(authenticationAlert)).getText();
        } catch (WebDriverException exception) {
            throw new IllegalStateException("Salesforce authentication error did not appear.", exception);
        }
    }
}
