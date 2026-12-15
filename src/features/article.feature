Feature: Article pages
  @TC-003 @P0 @flaky @integration
  Scenario: First article from the home page has valid metadata
    When I open the first article link found on the home page
    Then the response status should be 200
    And the article og:title and og:image should not be empty
    And the canonical URL should contain the article path

  @TC-013 @P1 @integration
  Scenario: First topic link from the home page opens
    When I open the first topic link found on the home page
    Then the response status should be 200

  @TC-017 @P1 @regression
  Scenario: Nonexistent article id does not cause a server error
    When I open the path "article.nonexistent.path"
    Then the response status should be below "status.max.exclusive"

  @TC-024 @P1 @sanity
  Scenario: Guest can read a public article without login
    When I open the first article link found on the home page
    Then the browser should not have been redirected to the login page
