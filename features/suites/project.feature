Feature: project

  A Verdant Studio project as its own isolated instance, in app/src/Studio/Project.lex.tex.
  The app answers studio TAB project TAB maintainer TAB PROJECT TAB GENESIS with the project's
  maintainer, studio TAB project TAB link TAB PROJECT TAB PRISMID TAB SERVICE TAB LOGIN with what a
  linked identity may do, and studio TAB project TAB access TAB PROJECT TAB TARGET TAB
  REQUESTER TAB SCOPE with the signing request it hands to Verdant Engine, or a refusal.

  @VS-38 @build
  Scenario: A Verdant Studio project's maintainer, by Studio.Project, is the Prism ID of its Genesis Owner, who bootstraps it with a non-extractable Prism ID and no GitHub account (VE-70 genesisBootstrapValid), because the Prism ID is Verdant's only primary identity (REQ-PRISM-ID-PRIMARY)
    Given the project model in app/src/Studio/Project.lex.tex
    When prism-code check has Lean's kernel prove Studio.Project.the_genesis_owners_prism_id_maintains_the_project
    Then the Genesis Owner prism:alex maintains verdant-studio
    And prism-code build replays that maintainer request, answered maintainer of verdant-studio: prism:alex

  @VS-39 @build @rejects
  Scenario: Verdant depends only on Verdant, so Studio.Project refuses a maintainer named by anything but a Prism ID, such as a GitHub login, naming it and the project (REQ-PRISM-ID-PRIMARY)
    Given the project model in app/src/Studio/Project.lex.tex
    When prism-code check has Lean's kernel prove Studio.Project.refuses_a_maintainer_that_is_not_a_prism_id
    Then the GitHub login afflom named as the maintainer of verdant-studio is answered with the refusal that names both
    And prism-code build replays that maintainer request, answered with that refusal

  @VS-40 @build @rejects
  Scenario: Each Verdant Studio project is its own isolated instance, so Studio.Project refuses a request about any other project, naming the instance that answers it
    Given the project model in app/src/Studio/Project.lex.tex
    When prism-code check has Lean's kernel prove Studio.Project.refuses_a_request_about_another_project
    Then an access request to verdant-studio about other-game is answered with the isolation refusal
    And prism-code build replays that request, answered with that refusal

  @VS-41 @build
  Scenario: Studio.Project hands an access request to its own project on to Verdant Engine's signing-request and admin-approval scheme, VE-70, as the typed request that names the requester, the project and the scope for its maintainers to approve or reject, and decides none of it itself
    Given the project model in app/src/Studio/Project.lex.tex
    When prism-code check has Lean's kernel prove Studio.Project.hands_an_access_request_to_the_engine
    Then an access request of prism:agent to verdant-studio for contribute is answered with the signing request for VE-70 that names all three
    And prism-code build replays that request, answered with that signing request

  @VS-277 @build
  Scenario: A GitHub, Google or other identity is linked to a Prism ID, by Studio.Project, as W3C PROV-O wasAttributedTo, only to push and pull that service's mirror and content feeds, and it gives no access to or authority in Verdant (REQ-PRISM-ID-PRIMARY)
    Given the project model in app/src/Studio/Project.lex.tex
    When prism-code check has Lean's kernel prove Studio.Project.a_linked_identity_only_mirrors
    Then the github identity afflom linked to prism:alex only pushes and pulls the github mirror of verdant-studio and its content feeds
    And prism-code build replays that link request, answered with what the link may do

  @VS-278 @build @rejects
  Scenario: Studio.Project refuses to link a service identity to anything but a Prism ID, naming the identity, the service and what it was to be linked to (REQ-PRISM-ID-PRIMARY)
    Given the project model in app/src/Studio/Project.lex.tex
    When prism-code check has Lean's kernel prove Studio.Project.refuses_to_link_an_identity_to_no_prism_id
    Then the github identity afflom linked to alex, which is no Prism ID, is answered with the refusal
    And prism-code build replays that link request, answered with that refusal

  @VS-42 @open
  Scenario: Verdant Engine's VE-70 signing-request and admin-approval scheme is callable from Verdant Studio, so that the signing request Studio.Project hands on for an access request is decided by the engine; REQ-PROJECT-INSTANCE depends on it, and until the engine exposes it Studio holds the request it would send
    Given the signing request of VS-41
    When Verdant Engine exposes VE-70 to Verdant Studio
    Then the engine decides the request, which Studio does not do itself
