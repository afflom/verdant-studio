Feature: gui-history

  The history journey, in app/src/Studio/Gui/History.lex.tex.

  @VS-334 @build
  Scenario: A change's history is the ordered collection of its activities, newest first (ActivityStreams 2.0, ForgeFed Push), and only an admin's latest verdict on the current revision counts toward the quorum (VE-70), so Studio.Gui.History shows every event and tallies only those
    Given the model in app/src/Studio/Gui/History.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.History.history_counts_only_current_admin_approvals
    Then the stale and non-admin approvals are recorded and one admin approval counts
    And prism-code build replays that request, answered with that answer

  @VS-335 @build
  Scenario: A verdict imported from a linked identity carries no Prism ID signature (VE-70 signingRequestAdmissible), so Studio.Gui.History records it and counts it toward no quorum
    Given the model in app/src/Studio/Gui/History.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.History.an_imported_verdict_is_recorded_not_counted
    Then the GitHub approval is recorded and not counted
    And prism-code build replays that request, answered with that answer

  @VS-336 @build
  Scenario: An admin's latest verdict on a revision stands (VE-70), so Studio.Gui.History counts no approval from an admin who rejected after approving
    Given the model in app/src/Studio/Gui/History.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.History.a_later_rejection_withdraws_an_approval
    Then the withdrawn approval does not count
    And prism-code build replays that request, answered with that answer

  @VS-337 @build
  Scenario: A change opens at its first push (Studio.Revision), so Studio.Gui.History names a change with no push as having no revision, with compare disabled
    Given the model in app/src/Studio/Gui/History.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.History.a_change_with_no_push_has_no_history
    Then the empty history says nothing was pushed
    And prism-code build replays that request, answered with that answer

  @VS-338 @build @rejects
  Scenario: Each event of a change is one of its activities, a push, comment, approve, reject or finalize (ActivityStreams 2.0, ForgeFed), so Studio.Gui.History refuses any other and identifies it in the view
    Given the model in app/src/Studio/Gui/History.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.History.refuses_an_event_that_is_no_activity
    Then the merge event is refused
    And prism-code build replays that request, answered with that answer
