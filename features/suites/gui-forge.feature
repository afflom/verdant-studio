Feature: gui-forge

  The forge journeys, as agents use them and as WCAG 2.2 audits them, in app/src/Studio/Gui/Forge.lex.tex.

  @VS-349 @build
  Scenario: Agents are Verdant users with the same experience as people (REQ-AGENT-USERS), so an agent perceives the change journey through the MCP resource verdant-studio://gui/change, with the view a person sees
    Given the model in app/src/Studio/Gui/Forge.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Forge.an_agent_perceives_a_change_through_its_mcp_resource
    Then the agent reads the same change view through its MCP resource
    And prism-code build replays that request, answered with that answer

  @VS-350 @build @rejects
  Scenario: An agent is held to the guards a person is held to (REQ-AGENT-USERS, VE-70 signingRequestAdmissible), so its approve on a superseded revision is refused
    Given the model in app/src/Studio/Gui/Forge.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Forge.an_agent_is_held_to_the_verdict_guards_a_person_is_held_to and Studio.Gui.Change.a_superseded_revision_takes_no_verdict
    Then the agent's approve on revision 1 is refused
    And prism-code build replays that request, answered with that answer

  @VS-351 @build
  Scenario: An agent enacts an enabled action as an MCP tools/call over Stitch (Studio.Agent.Interface.Transport), so its comment on a change is enacted
    Given the model in app/src/Studio/Gui/Forge.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Forge.an_agent_is_held_to_the_verdict_guards_a_person_is_held_to and Studio.Gui.Change.a_superseded_revision_takes_no_verdict
    Then the agent's comment is enacted over Stitch
    And prism-code build replays that request, answered with that answer

  @VS-352 @build
  Scenario: Every Studio UI journey meets WCAG 2.2 for people and agents alike (Studio.Gui.Accessibility), so the inbox journey's view tree conforms to its titles, labels, error identification and action states
    Given the model in app/src/Studio/Gui/Forge.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Forge.the_inbox_journey_conforms
    Then the inbox view conforms
    And prism-code build replays that request, answered with that answer

  @VS-353 @build
  Scenario: Every Studio UI journey meets WCAG 2.2 for people and agents alike (Studio.Gui.Accessibility), so the change journey's view tree conforms to its titles, labels, error identification and action states
    Given the model in app/src/Studio/Gui/Forge.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Forge.the_change_journey_conforms
    Then the change view conforms
    And prism-code build replays that request, answered with that answer

  @VS-354 @build
  Scenario: Every Studio UI journey meets WCAG 2.2 for people and agents alike (Studio.Gui.Accessibility), so the history journey's view tree conforms to its titles, labels, error identification and action states
    Given the model in app/src/Studio/Gui/Forge.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Forge.the_history_journey_conforms
    Then the history view conforms
    And prism-code build replays that request, answered with that answer

  @VS-355 @build
  Scenario: Every Studio UI journey meets WCAG 2.2 for people and agents alike (Studio.Gui.Accessibility), so the code journey's view tree conforms to its titles, labels, error identification and action states
    Given the model in app/src/Studio/Gui/Forge.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Forge.the_code_journey_conforms
    Then the code view conforms
    And prism-code build replays that request, answered with that answer

  @VS-356 @build
  Scenario: Every Studio UI journey meets WCAG 2.2 for people and agents alike (Studio.Gui.Accessibility), so the chat journey's view tree conforms to its titles, labels, error identification and action states
    Given the model in app/src/Studio/Gui/Forge.lex.tex
    When prism-code check has Lean's kernel prove Studio.Gui.Forge.the_chat_journey_conforms
    Then the chat view conforms
    And prism-code build replays that request, answered with that answer
