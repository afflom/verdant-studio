Feature: gui-inbox

  The inbox journey, in app/src/Studio/Gui/Inbox.lex.tex.

  @VS-320 @build
  Scenario: An inbox in ActivityPub is the OrderedCollection of activities addressed to an actor, so Studio.Gui.Inbox presents the changes addressed to a Prism ID for a verdict, each with its current revision, the viewer's verdict and an open action
    Given the model in app/src/Studio/Gui/Inbox.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Inbox.inbox_lists_the_changes_awaiting_a_verdict
    Then prism:alex sees k7f3a awaiting a verdict and k2b9c approved, both openable
    And prism-code build replays that request, answered with that answer

  @VS-321 @build
  Scenario: Only an admin's verdict counts toward the quorum (VE-70 quorumThresholdValid), so Studio.Gui.Inbox tells a viewer who is not an admin that its verdicts are recorded as comments
    Given the model in app/src/Studio/Gui/Inbox.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Inbox.a_non_admin_inbox_counts_toward_no_quorum
    Then prism:maura is told its verdicts count toward no quorum
    And prism-code build replays that request, answered with that answer

  @VS-322 @build
  Scenario: An empty OrderedCollection has no items (ActivityStreams 2.0), so Studio.Gui.Inbox names an empty inbox as one where nothing waits
    Given the model in app/src/Studio/Gui/Inbox.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Inbox.an_empty_inbox_says_nothing_waits
    Then the empty inbox says nothing waits
    And prism-code build replays that request, answered with that answer

  @VS-323 @build @rejects
  Scenario: An inbox belongs to an actor's Prism ID, never to a linked identity (REQ-PRISM-ID-PRIMARY), so Studio.Gui.Inbox refuses to present the inbox of a GitHub login
    Given the model in app/src/Studio/Gui/Inbox.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Inbox.refuses_the_inbox_of_a_linked_identity
    Then the GitHub login's inbox is refused
    And prism-code build replays that request, answered with that answer

  @VS-324 @build @rejects
  Scenario: Each inbox item names its change, current revision and the viewer's verdict, so Studio.Gui.Inbox refuses an item that names fewer, and identifies the error in the view (WCAG 2.2 3.3.1)
    Given the model in app/src/Studio/Gui/Inbox.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Inbox.refuses_an_entry_with_no_verdict
    Then the item with no verdict is refused in the view
    And prism-code build replays that request, answered with that answer
