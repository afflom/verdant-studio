Feature: gui-change

  The change journey, in app/src/Studio/Gui/Change.lex.tex.

  @VS-325 @build
  Scenario: A change page shows the change's revisions as pushed git commits and its hunks against its base in the git diff format, each line numbered as the unified format counts it and each hunk anchored as an RFC 5147 range, so an admin viewing the current revision has comment, annotate, approve and reject enabled (VE-70)
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.an_admin_judges_the_current_revision
    Then prism:alex sees both revisions, the hunk's kept, removed and added lines, and every action enabled
    And prism-code build replays that request, answered with that answer

  @VS-326 @build
  Scenario: A signing request names the one revision it admits (VE-70 signingRequestAdmissible), so Studio.Gui.Change shows a superseded revision as superseded, with approve and reject disabled and comments open
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.a_superseded_revision_takes_no_verdict
    Then revision 1 is shown as superseded with approve and reject disabled
    And prism-code build replays that request, answered with that answer

  @VS-327 @build
  Scenario: Only admins' verdicts count (VE-70), so Studio.Gui.Change gives a viewer who is not an admin comment and annotate, never approve or reject
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.a_non_admin_comments_and_never_judges
    Then prism:maura can comment and annotate but not approve or reject
    And prism-code build replays that request, answered with that answer

  @VS-328 @build
  Scenario: In the unified format an added file's hunk runs from the empty range -0,0 and its new lines are numbered from 1 (git diff format), so Studio.Gui.Change numbers them so
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.an_added_file_is_numbered_from_one
    Then the added lines are numbered 1 and 2
    And prism-code build replays that request, answered with that answer

  @VS-329 @build @rejects
  Scenario: A hunk carries exactly the old and new line counts its header gives (unified diff format), so Studio.Gui.Change refuses a hunk with more lines, and disables annotate, approve and reject so nobody judges what the view cannot show
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.refuses_a_hunk_with_more_lines_than_its_header
    Then the extra line is refused and no verdict is enabled
    And prism-code build replays that request, answered with that answer

  @VS-330 @build @rejects
  Scenario: A hunk carries exactly the line counts its header gives (unified diff format), so Studio.Gui.Change refuses a hunk that ends before them
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.refuses_a_hunk_that_ends_early
    Then the short hunk is refused
    And prism-code build replays that request, answered with that answer

  @VS-331 @build @rejects
  Scenario: A revision is a commit named by its git object name (git object format), so Studio.Gui.Change refuses a change whose head is named by a branch and enables no action
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.refuses_a_head_named_by_a_branch
    Then the branch head is refused
    And prism-code build replays that request, answered with that answer

  @VS-332 @build @rejects
  Scenario: A change has only the revisions pushed to it (ForgeFed Push), so Studio.Gui.Change refuses to show a revision beyond its last
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.refuses_a_revision_the_change_has_not
    Then revision 4 of a one-revision change is refused
    And prism-code build replays that request, answered with that answer

  @VS-333 @build @rejects
  Scenario: Every reviewer is named by its Prism ID (REQ-PRISM-ID-PRIMARY), so Studio.Gui.Change refuses to present a change to a linked identity and enables no action
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.refuses_a_linked_identity_as_reviewer
    Then the GitHub login is refused
    And prism-code build replays that request, answered with that answer

  @VS-357 @build
  Scenario: A line of a hunk is carried on the request with TAB and % percent-encoded as %09 and %25 (RFC 3986 2.1), since the request's fields are TAB-separated, so Studio.Gui.Change shows the line with its TAB restored
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.a_line_holding_a_tab_is_shown_with_it
    Then the Makefile lines are shown with their TABs
    And prism-code build replays that request, answered with that answer

  @VS-358 @build
  Scenario: A path is a URI path whose ':' is percent-encoded as %3A (RFC 3986 2.1), and the RFC 5147 fragment that anchors its lines is part of that URI, so Studio.Gui.Change keeps the path encoded in the hunk header and its anchor, and restores a literal % in the line
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.a_path_keeps_its_percent_encoding
    Then the path stays encoded and the line reads 100% done
    And prism-code build replays that request, answered with that answer

  @VS-359 @build
  Scenario: In the git diff format a line beginning with a backslash marks that the line before it ends with no newline, and counts toward neither range, so Studio.Gui.Change shows the marker without counting it
    Given the model in app/src/Studio/Gui/Change.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Change.marks_a_last_line_with_no_newline
    Then both markers are shown and the counts still close
    And prism-code build replays that request, answered with that answer
