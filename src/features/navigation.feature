Feature: Navigation
  @TC-009 @P1 @integration
  Scenario: Mobile and desktop user agents land on their own hosts
    When a fresh browser context with the user agent "mobile.user.agent" opens the home path "home.path"
    Then that context should end on the host "home.host.mobile"
    When a fresh browser context with the user agent "desktop.user.agent" opens the home path "home.path"
    Then that context should end on the host "home.host.desktop"

  @TC-012 @P0 @smoke @sanity
  Scenario: Channel News link on the home page leads to the news channel
    When I open the path "home.path"
    And I click the home page link to "nav.channel.link.href"
    Then the browser location path should equal "channel.news.path"

  @TC-028 @P1 @integration
  Scenario: Browser back and forward move between home and breaking news
    When I open the path "home.path"
    And I navigate to "nav.second.path" in the same tab
    Then the browser location path should equal "nav.second.path"
    When I go back in browser history
    Then the browser location path should equal "home.path"
    When I go forward in browser history
    Then the browser location path should equal "nav.second.path"
