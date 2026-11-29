Feature: revision

  A change's revisions and the hunks between them, in app/src/Studio/Revision.lex.tex. The app answers studio TAB revision TAB push TAB CHANGE
  TAB COUNT TAB HEAD, and studio TAB revision TAB hunk TAB PATH TAB OLDSTART TAB OLDCOUNT TAB NEWSTART TAB NEWCOUNT.

  @VS-302 @build
  Scenario: A change in Verdant Studio is a sequence of revisions, each one a pushed git commit (git object format, REQ-FORGE-PARITY), so Studio.Revision opens a change at its first revision
    Given the revision model in app/src/Studio/Revision.lex.tex
    When prism-code check has Lean's kernel prove Studio.Revision.a_first_push_opens_a_change
    Then the first push opens revision 1
    And prism-code build replays that request, answered with that answer

  @VS-303 @build
  Scenario: A signing request names the one revision it admits (VE-70 signingRequestAdmissible), so Studio.Revision makes each push a new revision that supersedes the last, whose verdicts are then recorded and not counted (Studio.Review)
    Given the revision model in app/src/Studio/Revision.lex.tex
    When prism-code check has Lean's kernel prove Studio.Revision.a_new_revision_supersedes_the_last
    Then the push supersedes the last revision
    And prism-code build replays that request, answered with that answer

  @VS-304 @build @rejects
  Scenario: A revision is a commit named by its git object name (git object format, SHA-1 or SHA-256), so Studio.Revision refuses a head named any other way, such as a branch
    Given the revision model in app/src/Studio/Revision.lex.tex
    When prism-code check has Lean's kernel prove Studio.Revision.refuses_a_head_that_is_no_object_name
    Then the head named by a branch is refused
    And prism-code build replays that request, answered with that answer

  @VS-305 @build
  Scenario: The difference between two revisions is written in the git diff format (diff --git, unified hunks), each hunk headed by its old and new ranges, and its new lines are the RFC 5147 range that review comments anchor to (Studio.Review), so Studio.Revision heads a hunk with both ranges and anchors its new lines
    Given the revision model in app/src/Studio/Revision.lex.tex
    When prism-code check has Lean's kernel prove Studio.Revision.a_hunk_header_carries_both_ranges
    Then the hunk is headed by both ranges and anchored at its new lines
    And prism-code build replays that request, answered with that answer

  @VS-306 @build
  Scenario: In the unified format a range of one line is written as its start alone (git diff format (diff --git, unified hunks)), so Studio.Revision omits the count of a one line range
    Given the revision model in app/src/Studio/Revision.lex.tex
    When prism-code check has Lean's kernel prove Studio.Revision.a_one_line_range_omits_its_count
    Then the one line ranges carry no count
    And prism-code build replays that request, answered with that answer

  @VS-307 @build
  Scenario: In the unified format an empty range starts at the line before it, so a file's first lines are added against -0,0 (git diff format (diff --git, unified hunks)), so Studio.Revision heads an added file's hunk from the empty range
    Given the revision model in app/src/Studio/Revision.lex.tex
    When prism-code check has Lean's kernel prove Studio.Revision.an_added_file_starts_from_an_empty_range
    Then the added file's hunk starts from -0,0
    And prism-code build replays that request, answered with that answer

  @VS-308 @build @rejects
  Scenario: Lines of a hunk are numbered from 1, and only an empty range starts at 0 (git diff format (diff --git, unified hunks)), so Studio.Revision refuses a nonempty range that starts at 0
    Given the revision model in app/src/Studio/Revision.lex.tex
    When prism-code check has Lean's kernel prove Studio.Revision.refuses_a_range_starting_at_zero
    Then the nonempty range at 0 is refused
    And prism-code build replays that request, answered with that answer

  @VS-309 @build @rejects
  Scenario: A hunk's ranges are decimal line numbers (git diff format (diff --git, unified hunks)), so Studio.Revision refuses a range that is no number
    Given the revision model in app/src/Studio/Revision.lex.tex
    When prism-code check has Lean's kernel prove Studio.Revision.refuses_a_range_that_is_no_number
    Then the range that is no number is refused
    And prism-code build replays that request, answered with that answer
