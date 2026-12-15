Feature: Channels and sections

  @TC-010 @P1 @sanity
  Scenario Outline: Channel pages load
    When I open the channel named "<channel>"
    Then the response status should be 200
    And the channel or section page title should not be empty
    And the channel page should have more than "channel.min.links" links

    Examples:
      | channel       |
      | news          |
      | bisnis        |
      | entertainment |
      | tekno         |
      | otomotif      |
      | mom           |
      | bola-sports   |
      | woman         |
      | bolanita      |

  @TC-011 @P1 @regression
  Scenario Outline: Section pages load
    When I open the section path "<section>"
    Then the response status should be 200
    And the channel or section page title should not be empty

    Examples:
      | section        |
      | /breakingnews  |
      | /kumparan-plus |
      | /feed          |
      | /video-story   |
      | /audio-story   |
      | /opini-cerita  |

  @TC-016 @P1 @regression
  Scenario: Unknown page shows not found
    When I open the path "notfound.path"
    Then the response status should be 404
    And the not-found page should display the text "notfound.text"
