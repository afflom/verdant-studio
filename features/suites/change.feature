Feature: change

  A change as a Prism ID signed signing request, in app/src/Studio/Runtime/Change.lex.tex. The app answers studio TAB change TAB merge TAB
  CONTRIBUTOR TAB MAINTAINER TAB REVISION TAB SIGNATURE TAB VERDICT TAB EPOCH TAB EXPIRY TAB GATE TAB GRANT TAB APPROVALS TAB THRESHOLD TAB ADMINS.

  @VS-270 @build
  Scenario: A contributor's change reaches Verdant Studio as a Prism ID signed mergeCommit signing request (Verdant Engine governance, VERDANT-ENGINE-GOVERNANCE-2.22.4, VE-70), not a GitHub pull request (REQ-SELF-RUNTIME), so Studio.Runtime.Change finalizes a signed, current change whose studio check passed under its maintainer's standing grant, and GitHub receives it only as the mirror of a release
    Given the change model in app/src/Studio/Runtime/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Runtime.Change.a_standing_grant_finalizes_a_signed_passing_change
    Then the signed passing change is finalized by the standing grant
    And prism-code build replays that request, answered with that answer

  @VS-271 @build
  Scenario: A signing request is admitted by its admins' quorum (VE-70 signingRequestAdmissible and quorumThresholdValid, VERDANT-ENGINE-GOVERNANCE-2.22.4), so Studio.Runtime.Change finalizes a change with no standing grant once the quorum of its admins approved it
    Given the change model in app/src/Studio/Runtime/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Runtime.Change.a_quorum_finalizes_a_change_without_a_grant
    Then the change is finalized by the quorum of one admin
    And prism-code build replays that request, answered with that answer

  @VS-272 @build @rejects
  Scenario: A signing request is admissible only when its requester signed it (VE-70 signingRequestAdmissible), so Studio.Runtime.Change refuses a change no Prism ID signed, naming the revision
    Given the change model in app/src/Studio/Runtime/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Runtime.Change.refuses_an_unsigned_change
    Then the unsigned change is refused
    And prism-code build replays that request, answered with that answer

  @VS-273 @build @rejects
  Scenario: A change is committed only when the studio check passed on it (Studio.Runtime.Gate), so Studio.Runtime.Change refuses a signed change whose check failed, naming the revision
    Given the change model in app/src/Studio/Runtime/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Runtime.Change.refuses_a_change_whose_check_failed
    Then the change whose check failed is refused
    And prism-code build replays that request, answered with that answer

  @VS-274 @build @rejects
  Scenario: A signing request needs its admins' quorum unless a standing grant covers it (VE-70 pendingApprovalSurvivesDeparture and standingGrantValidAfterDeparture), so Studio.Runtime.Change refuses a change with neither
    Given the change model in app/src/Studio/Runtime/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Runtime.Change.refuses_a_change_with_neither_grant_nor_quorum
    Then the change with no grant and no approval is refused
    And prism-code build replays that request, answered with that answer

  @VS-275 @build @rejects
  Scenario: A signing request is admissible only up to its expiry epoch (VE-70 signingRequestAdmissible), so Studio.Runtime.Change refuses an expired change, naming both epochs
    Given the change model in app/src/Studio/Runtime/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Runtime.Change.refuses_an_expired_change
    Then the expired change is refused
    And prism-code build replays that request, answered with that answer

  @VS-276 @build
  Scenario: An M-of-N admin quorum needs at least one approval and no more than the active admins, and two once there are two admins (VE-70 quorumThresholdValid, VERDANT-ENGINE-GOVERNANCE-2.22.4), so Studio.Runtime.Change proves that one admin is its own quorum and that two admins need two approvals
    Given the change model in app/src/Studio/Runtime/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Runtime.Change.one_admin_is_its_own_quorum and Studio.Runtime.Change.two_admins_need_two_approvals
    Then one admin is a quorum and two admins need two approvals
