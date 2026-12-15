Feature: SEO and performance
  @TC-030 @P1 @integration
  Scenario: robots.txt and sitemap.xml are available and linked
    When I request the site resources "robots.path" and "sitemap.path"
    Then both resources should respond with status 200
    And the robots file should reference the sitemap

  @TC-031 @P1 @integration
  Scenario: Plain HTTP is redirected to HTTPS
    When I request the plain HTTP home URL without following redirects
    Then the HTTP response should be a redirect to an https location

  @TC-032 @P1 @regression
  Scenario: Home page DOMContentLoaded is fast
    When I open the path "home.path"
    And I measure the DOMContentLoaded time of the page
    Then the DOMContentLoaded time should be below the property "dcl.max.ms" milliseconds
