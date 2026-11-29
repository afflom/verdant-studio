Feature: review

  Reviews of a change's revisions, in app/src/Studio/Review.lex.tex. The app answers studio TAB review TAB review TAB REVIEWER TAB ADMINS
  TAB CHANGE TAB REVISION TAB CURRENT TAB VERDICT TAB TARGET, where VERDICT is approve, reject or comment and TARGET is none or PATH#line=FROM,TO.

  @VS-294 @build
  Scenario: A change is reviewed in Verdant Studio by its project's admins, not on a GitHub pull request (REQ-FORGE-PARITY), and an admin's approval counts toward the admins' quorum (VE-70 quorumThresholdValid, VERDANT-ENGINE-GOVERNANCE-2.22.4), so Studio.Review counts an admin's approval of a change's current revision
    Given the review model in app/src/Studio/Review.lex.tex
    When prism-code check has Lean's kernel prove Studio.Review.an_admin_approval_of_the_current_revision_counts
    Then the admin's approval of the current revision counts
    And prism-code build replays that request, answered with that answer

  @VS-295 @build
  Scenario: A signing request names the one revision it admits (VE-70 signingRequestAdmissible, VERDANT-ENGINE-GOVERNANCE-2.22.4), so Studio.Review records a verdict on a superseded revision without counting it, naming both revisions
    Given the review model in app/src/Studio/Review.lex.tex
    When prism-code check has Lean's kernel prove Studio.Review.an_approval_of_a_superseded_revision_is_not_counted
    Then the verdict on the superseded revision is recorded and not counted
    And prism-code build replays that request, answered with that answer

  @VS-296 @build
  Scenario: An admin's rejection refuses a signing request (VE-70, VERDANT-ENGINE-GOVERNANCE-2.22.4), so Studio.Review records an admin's rejection of a change's current revision as refusing it until a new revision is judged
    Given the review model in app/src/Studio/Review.lex.tex
    When prism-code check has Lean's kernel prove Studio.Review.an_admin_rejection_refuses_the_revision
    Then the admin's rejection refuses the revision
    And prism-code build replays that request, answered with that answer

  @VS-297 @build
  Scenario: Only a project's admins form its quorum (VE-70 quorumThresholdValid, VERDANT-ENGINE-GOVERNANCE-2.22.4), so Studio.Review records the verdict of a reviewer who is not an admin as a comment, not an approval
    Given the review model in app/src/Studio/Review.lex.tex
    When prism-code check has Lean's kernel prove Studio.Review.a_verdict_of_a_non_admin_is_a_comment
    Then the non-admin's verdict is a comment
    And prism-code build replays that request, answered with that answer

  @VS-298 @build
  Scenario: A review comment on lines of a file is a W3C Web Annotation whose FragmentSelector conforms to RFC 5147 (line=FROM,TO), carried in the conversation of the change's reviewers (REQ-FORGE-PARITY, REQ-MESSAGING-PARTIES), so Studio.Review annotates the named lines of the revision
    Given the review model in app/src/Studio/Review.lex.tex
    When prism-code check has Lean's kernel prove Studio.Review.a_line_comment_is_a_web_annotation
    Then the line comment targets those lines of the revision
    And prism-code build replays that request, answered with that answer

  @VS-299 @build @rejects
  Scenario: Every reviewer is named by its Prism ID, and a GitHub login is only a linked identity (REQ-PRISM-ID-PRIMARY), so Studio.Review refuses a reviewer named any other way, naming it
    Given the review model in app/src/Studio/Review.lex.tex
    When prism-code check has Lean's kernel prove Studio.Review.refuses_a_reviewer_named_by_no_prism_id
    Then the reviewer named by a GitHub login is refused
    And prism-code build replays that request, answered with that answer

  @VS-300 @build @rejects
  Scenario: A line comment's target is a file and its lines as an RFC 5147 fragment, so Studio.Review refuses a target that names no lines
    Given the review model in app/src/Studio/Review.lex.tex
    When prism-code check has Lean's kernel prove Studio.Review.refuses_a_target_naming_no_lines
    Then the target naming no lines is refused
    And prism-code build replays that request, answered with that answer

  @VS-301 @build @rejects
  Scenario: A signing request admits a whole revision (VE-70 signingRequestAdmissible, VERDANT-ENGINE-GOVERNANCE-2.22.4), so Studio.Review refuses a verdict that targets lines of a file
    Given the review model in app/src/Studio/Review.lex.tex
    When prism-code check has Lean's kernel prove Studio.Review.refuses_a_verdict_on_lines
    Then the verdict on lines is refused
    And prism-code build replays that request, answered with that answer
