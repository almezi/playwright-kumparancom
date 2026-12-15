Feature: Home page

  @TC-001 @P0 @smoke
  Scenario: Home page loads
    When I open the path "home.path"
    Then the response status should be 200
    And the page title should contain "home.title.contains"
    And the page host should equal the expected host for the current profile

  @TC-002 @P0
  Scenario: Home page exposes navigation and article links
    When I open the path "home.path"
    Then the home page should have navigation links for the targets in "nav.targets"
    And the home page should have article links

  @TC-027 @P1 @flaky
  Scenario: Scrolling the home page loads more links
    When I open the path "home.path"
    And I scroll the home page down the number of times in "home.scroll.times"
    Then the home page link count should have increased

  @TC-029 @P1
  Scenario: Home page has no horizontal overflow
    When I open the path "home.path"
    Then the home page should not overflow horizontally
