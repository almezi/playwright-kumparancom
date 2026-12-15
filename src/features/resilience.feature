Feature: Resilience and edge cases
  @TC-018 @P1 @regression
  Scenario: Search results page does not cause a server error
    When I open the path "search.path"
    Then the response status should be below "status.max.exclusive"

  @TC-019 @P1 @integration
  Scenario: Channel page still renders text when XHR and fetch requests are aborted
    Given all XHR and fetch requests of this scenario are aborted
    When I open the path "channel.news.path" with a step timeout
    Then the page should still render visible text

  @TC-035 @P2 @regression
  Scenario: Very long URL path does not cause a server error
    When I open a path of "long.path.length" characters
    Then the response status should be below "status.max.exclusive"

  @TC-026 @P1 @blocked @requires-account @regression
  Scenario: Free account sees the paywall on a kumparanPLUS article
    Given I sign in with the free account from the environment for the paywall check
    When I open the kumparanPLUS article URL "paywall.article.url"
    Then the kumparanPLUS paywall should be shown
    And the full article text should not be in the page HTML
