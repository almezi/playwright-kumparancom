Feature: Login
  @TC-020 @P1 @regression
  Scenario: Invalid email format and short password show validation messages
    Given I am on the login page
    When I submit the login form with email "login.invalid.email" and password "login.short.password"
    Then the login message "login.error.email" should be shown
    And the login message "login.error.password" should be shown
    And the login page URL path should still equal the property "login.path"

  @TC-021 @P1 @flaky @regression
  Scenario: Empty login form is not submitted and creates no session
    Given I am on the login page
    When I submit the empty login form
    Then the login page URL path should still equal the property "login.path"
    And no login session should have been created

  @TC-022 @P1 @regression
  Scenario: Password length boundary of 7 and 8 characters
    Given I am on the login page
    When I enter the valid-format email "login.valid.email.format" and password "login.password.7"
    Then the login message "login.error.password" should be shown
    When I enter the valid-format email "login.valid.email.format" and password "login.password.8"
    Then the login message "login.error.password" should not be shown

  @TC-036 @P2 @regression
  Scenario: Login accepts a very long email without crashing
    Given I am on the login page
    When I submit the login form with an email of "long.email.length" characters and password "login.password.8"
    Then the login page should still be rendered
    And the login page URL path should still equal the property "login.path"

  @TC-008 @P1 @requires-account @blocked @regression
  Scenario: Logging out ends the session
    Given I am logged in with the account from the environment
    When I log out and press the browser Back button
    Then the logged-out login button should be shown
    And the session should have ended
