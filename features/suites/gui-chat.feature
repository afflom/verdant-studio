Feature: gui-chat

  The chat journey, in app/src/Studio/Gui/Chat.lex.tex.

  @VS-344 @build
  Scenario: Humans and agents share one conversation construct, sealed to its members as an MLS group (RFC 9420, Studio.Conversation), so Studio.Gui.Chat shows a group's members and messages to a member, with send enabled once a message is drafted
    Given the model in app/src/Studio/Gui/Chat.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Chat.a_group_reads_its_messages
    Then prism:alex reads both messages and can send
    And prism-code build replays that request, answered with that answer

  @VS-345 @build
  Scenario: A conversation of one member is a note (Studio.Conversation), so Studio.Gui.Chat names it a note, and keeps send disabled while nothing is drafted
    Given the model in app/src/Studio/Gui/Chat.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Chat.a_note_has_one_member
    Then the note is named and send is disabled
    And prism-code build replays that request, answered with that answer

  @VS-346 @build @rejects
  Scenario: Only the members of an MLS group read and send its messages (RFC 9420 group membership), so Studio.Gui.Chat refuses a viewer who is not a member
    Given the model in app/src/Studio/Gui/Chat.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Chat.refuses_a_reader_who_is_no_member
    Then prism:maura is refused
    And prism-code build replays that request, answered with that answer

  @VS-347 @build @rejects
  Scenario: Every member of a conversation, human or machine, is named by its Prism ID (REQ-PRISM-ID-PRIMARY), so Studio.Gui.Chat refuses a conversation with a linked identity as a member
    Given the model in app/src/Studio/Gui/Chat.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Chat.refuses_a_member_that_is_no_prism_id
    Then the GitHub login is refused
    And prism-code build replays that request, answered with that answer

  @VS-348 @build @rejects
  Scenario: Only members send into an MLS group (RFC 9420), so Studio.Gui.Chat refuses to show a message whose sender is not a member
    Given the model in app/src/Studio/Gui/Chat.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Chat.hides_a_message_from_no_member
    Then prism:bob's message is not shown
    And prism-code build replays that request, answered with that answer
