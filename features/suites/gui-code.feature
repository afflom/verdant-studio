Feature: gui-code

  The code journey, in app/src/Studio/Gui/Code.lex.tex.

  @VS-339 @build
  Scenario: A git tree records each entry as MODE NAME, with modes 100644, 100755, 120000, 40000 and 160000 (git object format), so Studio.Gui.Code lists each entry with its kind and an open action
    Given the model in app/src/Studio/Gui/Code.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Code.the_code_browser_lists_a_tree
    Then each entry shows its kind and can be opened
    And prism-code build replays that request, answered with that answer

  @VS-340 @build
  Scenario: A file's lines are numbered from 1 and a range of them is addressed as an RFC 5147 fragment, so Studio.Gui.Code shows the lines with their numbers, names a blank line as blank and enables annotate on the range
    Given the model in app/src/Studio/Gui/Code.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Code.the_code_browser_shows_lines_to_annotate
    Then lines 3 to 5 are shown with the blank one named and annotate enabled
    And prism-code build replays that request, answered with that answer

  @VS-341 @build @rejects
  Scenario: Git records only the tree modes 100644, 100755, 120000, 40000 and 160000 (git object format), so Studio.Gui.Code refuses an entry of any other mode
    Given the model in app/src/Studio/Gui/Code.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Code.refuses_an_entry_of_no_git_mode
    Then the 100600 entry is refused
    And prism-code build replays that request, answered with that answer

  @VS-342 @build @rejects
  Scenario: A commit is named by its git object name (git object format), so Studio.Gui.Code refuses to browse one named by a branch
    Given the model in app/src/Studio/Gui/Code.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Code.refuses_a_commit_named_by_a_branch
    Then the branch is refused
    And prism-code build replays that request, answered with that answer

  @VS-343 @build @rejects
  Scenario: The lines of a file are numbered from 1 (RFC 5147 counts positions before them from 0), so Studio.Gui.Code refuses line 0
    Given the model in app/src/Studio/Gui/Code.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Code.refuses_line_zero
    Then line 0 is refused
    And prism-code build replays that request, answered with that answer
