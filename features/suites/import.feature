Feature: import

  The one-time GitHub import, in app/src/Studio/Import.lex.tex. The app answers studio TAB import TAB import TAB KIND TAB LOGIN TAB SEAT
  TAB ALIAS TAB COMMIT TAB DETAIL, where KIND is change, revision, verdict, annotation, message or ticket, SEAT is the Prism ID the login is linked to or none,
  ALIAS is github:pull/N or github:issue/N, COMMIT is a git object name or none, and DETAIL is a state, a verdict or a target.

  @VS-310 @build
  Scenario: A GitHub pull request is imported once as a Studio change (REQ-FORGE-PARITY), named by its kappa, with its number kept only as an alias, so Studio.Import admits a pull as a change
    Given the import model in app/src/Studio/Import.lex.tex
    When prism-code check has Lean's kernel prove Studio.Import.a_pull_imports_as_a_change_named_by_its_kappa
    Then the pull is a change whose number is only an alias
    And prism-code build replays that request, answered with that answer

  @VS-311 @build
  Scenario: A change's revisions are its commits by git object name, read from the Verdant-hosted history (git object format, REQ-FORGE-PARITY), so Studio.Import admits a commit as a revision of the change
    Given the import model in app/src/Studio/Import.lex.tex
    When prism-code check has Lean's kernel prove Studio.Import.a_commit_imports_as_a_revision_from_verdant_history
    Then the commit is a revision of the change
    And prism-code build replays that request, answered with that answer

  @VS-312 @build
  Scenario: Only a signing request signed by a Prism ID is admissible (VE-70 signingRequestAdmissible), and a GitHub review carries no such signature, so Studio.Import records a maintainer's imported verdict as history that is not counted
    Given the import model in app/src/Studio/Import.lex.tex
    When prism-code check has Lean's kernel prove Studio.Import.an_imported_approval_is_history_not_quorum
    Then the imported approval is recorded and not counted
    And prism-code build replays that request, answered with that answer

  @VS-313 @build
  Scenario: The projects are maintained by the seven seated maintainers (REQ-FORGE-MAINTAINERS), so Studio.Import records the review of a login linked to no seat as a comment
    Given the import model in app/src/Studio/Import.lex.tex
    When prism-code check has Lean's kernel prove Studio.Import.an_unseated_review_is_a_comment
    Then the unseated review is a comment
    And prism-code build replays that request, answered with that answer

  @VS-314 @build
  Scenario: A review comment on lines of a file is a W3C Web Annotation whose FragmentSelector conforms to RFC 5147 (REQ-FORGE-PARITY), so Studio.Import admits an imported line comment as an annotation of those lines at its commit
    Given the import model in app/src/Studio/Import.lex.tex
    When prism-code check has Lean's kernel prove Studio.Import.an_imported_line_comment_is_a_web_annotation
    Then the line comment annotates those lines
    And prism-code build replays that request, answered with that answer

  @VS-315 @build
  Scenario: Discussion is carried by Studio.Conversation (REQ-MESSAGING-PARTIES, REQ-FORGE-PARITY), so Studio.Import admits an imported comment as a message in the conversation its alias names
    Given the import model in app/src/Studio/Import.lex.tex
    When prism-code check has Lean's kernel prove Studio.Import.an_imported_comment_is_a_conversation_message
    Then the comment is a message of that conversation
    And prism-code build replays that request, answered with that answer

  @VS-316 @build
  Scenario: A GitHub issue is a ForgeFed Ticket with its conversation (REQ-FORGE-PARITY), so Studio.Import admits an issue as a ticket whose number is only an alias
    Given the import model in app/src/Studio/Import.lex.tex
    When prism-code check has Lean's kernel prove Studio.Import.an_issue_imports_as_a_ticket
    Then the issue is a ticket
    And prism-code build replays that request, answered with that answer

  @VS-317 @build @rejects
  Scenario: A change is named by its kappa and a GitHub number is only an alias (REQ-FORGE-PARITY), so Studio.Import refuses a change named by a bare number
    Given the import model in app/src/Studio/Import.lex.tex
    When prism-code check has Lean's kernel prove Studio.Import.refuses_a_bare_github_number
    Then the bare number is refused
    And prism-code build replays that request, answered with that answer

  @VS-318 @build @rejects
  Scenario: A revision is named by its full git object name (git object format), so Studio.Import refuses an abbreviated or malformed commit
    Given the import model in app/src/Studio/Import.lex.tex
    When prism-code check has Lean's kernel prove Studio.Import.refuses_a_revision_naming_no_commit
    Then the abbreviated commit is refused
    And prism-code build replays that request, answered with that answer

  @VS-319 @build @rejects
  Scenario: Studio has its own constructs and is not a GitHub clone (REQ-FORGE-PARITY), so Studio.Import refuses a GitHub shape it has no construct for, naming it
    Given the import model in app/src/Studio/Import.lex.tex
    When prism-code check has Lean's kernel prove Studio.Import.refuses_a_github_shape_studio_does_not_have
    Then the GitHub-only shape is refused
    And prism-code build replays that request, answered with that answer
