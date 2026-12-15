Feature: Security and guest access
  @TC-004 @P0 @regression
  Scenario: XSS payloads in the query string are not executed or reflected
    Given I listen for browser dialogs
    When I open the XSS script query
    Then no browser dialog should have appeared
    And the page source should not contain the raw property "security.script.raw"
    When I open the XSS image payload query
    Then no browser dialog should have appeared
    And the page source should not contain the raw property "security.img.raw"

  @TC-005 @P0 @integration
  Scenario: Guest is redirected from notifications to login
    When I open the path "guest.redirect.path"
    Then the final URL path should equal the property "login.redirect.path"

  @TC-006 @P1 @regression
  Scenario: A clean context receives no auth cookies on the home page
    When I open the path "home.path"
    Then the browser context should hold no authentication cookie

  @TC-023 @P0 @regression
  Scenario Outline: Guest-protected path <index> is denied
    When I open guest-protected path number <index>
    Then the guest should be redirected to login or denied with status 401, 403 or 404

    Examples:
      | index |
      | 0     |
      | 1     |
      | 2     |
      | 3     |
