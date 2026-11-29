Feature: kernel

  The keyless kernel, in app/src/Studio/Conversation.lex.tex. The app answers studio TAB kernel TAB admit TAB CANDIDATE TAB PARENT TAB HEAD
  TAB LINEAGE TAB VERIFIER TAB MAINTAINER TAB SIGNATURE TAB VERDICT.

  @VS-288 @build
  Scenario: Single party communication is note taking (REQ-MESSAGING-PARTIES), so Studio.Conversation delivers a message in a conversation whose one member is its sender as a note, sealed to that Prism ID alone, as an MLS group of one member (RFC 9420)
    Given the kernel model in app/src/Studio/Conversation.lex.tex
    When prism-code check has Lean's kernel prove Studio.Conversation.a_note_is_a_conversation_of_one
    Then the note of prism:alex is sealed to it alone
    And prism-code build replays that request, answered with that answer

  @VS-289 @build
  Scenario: Humans and machines share the same chat constructs (REQ-MESSAGING-PARTIES, REQ-AGENT-USERS), so Studio.Conversation delivers a two party message between a person's and an agent's Prism IDs as a direct message, sealed to both members (RFC 9420)
    Given the kernel model in app/src/Studio/Conversation.lex.tex
    When prism-code check has Lean's kernel prove Studio.Conversation.a_human_and_a_machine_message_directly
    Then the direct message from prism:alex to prism:claude is sealed to both
    And prism-code build replays that request, answered with that answer

  @VS-290 @build
  Scenario: Machine to machine communication uses the same construct as human to human (REQ-MESSAGING-PARTIES), so Studio.Conversation delivers a direct message between two agents' Prism IDs exactly as between two people's
    Given the kernel model in app/src/Studio/Conversation.lex.tex
    When prism-code check has Lean's kernel prove Studio.Conversation.machines_message_each_other_as_people_do
    Then the direct message between two agents is sealed to both
    And prism-code build replays that request, answered with that answer

  @VS-291 @build
  Scenario: Multiparty communication shares arbitrary content among the members of a group (REQ-MESSAGING-PARTIES), so Studio.Conversation delivers a member's message in a conversation of three or more Prism IDs as a group message, sealed to each member (RFC 9420)
    Given the kernel model in app/src/Studio/Conversation.lex.tex
    When prism-code check has Lean's kernel prove Studio.Conversation.a_group_message_reaches_every_member
    Then the group message of prism:bob is sealed to each of the three members
    And prism-code build replays that request, answered with that answer

  @VS-292 @build @rejects
  Scenario: Only a group's members send in it (RFC 9420), so Studio.Conversation refuses a sender that is not a member of the conversation, naming it and the members
    Given the kernel model in app/src/Studio/Conversation.lex.tex
    When prism-code check has Lean's kernel prove Studio.Conversation.refuses_a_sender_outside_the_conversation
    Then the sender outside the conversation is refused
    And prism-code build replays that request, answered with that answer

  @VS-293 @build @rejects
  Scenario: Every member of a conversation is named by its Prism ID (REQ-PRISM-ID-PRIMARY), so Studio.Conversation refuses a conversation with a member named any other way, such as a GitHub login, naming it
    Given the kernel model in app/src/Studio/Conversation.lex.tex
    When prism-code check has Lean's kernel prove Studio.Conversation.refuses_a_member_named_by_no_prism_id
    Then the member named by a GitHub login is refused
    And prism-code build replays that request, answered with that answer
