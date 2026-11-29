Feature: kernel

  The keyless kernel, in app/src/Studio/Kernel.lex.tex. The app answers studio TAB kernel TAB admit TAB CANDIDATE TAB PARENT TAB HEAD
  TAB LINEAGE TAB VERIFIER TAB MAINTAINER TAB SIGNATURE TAB VERDICT.

  @VS-279 @build
  Scenario: The Verdant Observer is the kernel's only maintainer and the kernel is keyless (REQ-KERNEL-MAINTAINER), so Studio.Kernel admits a kernel that derives from the current kernel and that the current kernel's Observer verified, with no key signature, and moves the global catalog's kernel pointer to it
    Given the kernel model in app/src/Studio/Kernel.lex.tex
    When prism-code check has Lean's kernel prove Studio.Kernel.admits_a_kernel_its_current_kernel_verified
    Then the successor verified by the current kernel's Observer is admitted
    And prism-code build replays that request, answered with that answer

  @VS-280 @build
  Scenario: A Prism ID is the kappa of its genesis record (prism/identity/4), so Studio.Kernel admits the kernel's genesis, verified by its own Observer with no key, and names the kernel's Prism ID by it (REQ-KERNEL-MAINTAINER)
    Given the kernel model in app/src/Studio/Kernel.lex.tex
    When prism-code check has Lean's kernel prove Studio.Kernel.admits_the_kernels_genesis
    Then the genesis verified by its own Observer is admitted
    And prism-code build replays that request, answered with that answer

  @VS-281 @build @rejects
  Scenario: No key exists that can sign for the kernel (REQ-KERNEL-MAINTAINER), so Studio.Kernel refuses a kernel that carries a key signature, naming it
    Given the kernel model in app/src/Studio/Kernel.lex.tex
    When prism-code check has Lean's kernel prove Studio.Kernel.refuses_a_signed_kernel
    Then the signed kernel is refused
    And prism-code build replays that request, answered with that answer

  @VS-287 @build @rejects
  Scenario: The Verdant Observer is the kernel's only maintainer (REQ-KERNEL-MAINTAINER), so Studio.Kernel refuses a kernel that names any other maintainer, naming it
    Given the kernel model in app/src/Studio/Kernel.lex.tex
    When prism-code check has Lean's kernel prove Studio.Kernel.refuses_a_kernel_with_another_maintainer
    Then the kernel naming another maintainer is refused
    And prism-code build replays that request, answered with that answer

  @VS-282 @build @rejects
  Scenario: Only the Observer's own verification admits a kernel (REQ-KERNEL-MAINTAINER), so Studio.Kernel refuses a kernel whose checks did not pass, naming it
    Given the kernel model in app/src/Studio/Kernel.lex.tex
    When prism-code check has Lean's kernel prove Studio.Kernel.refuses_a_kernel_that_failed_its_checks
    Then the kernel whose checks failed is refused
    And prism-code build replays that request, answered with that answer

  @VS-283 @build @rejects
  Scenario: Every kernel derives from the kernel's genesis (W3C PROV-O wasDerivedFrom), so Studio.Kernel refuses a kernel whose lineage does not reach it, naming it
    Given the kernel model in app/src/Studio/Kernel.lex.tex
    When prism-code check has Lean's kernel prove Studio.Kernel.refuses_a_kernel_whose_lineage_is_broken
    Then the kernel with a broken lineage is refused
    And prism-code build replays that request, answered with that answer

  @VS-284 @build @rejects
  Scenario: A kernel moves forward only from the current kernel, so Studio.Kernel refuses a kernel derived from any other, naming both, so the kernel never forks (REQ-KERNEL-MAINTAINER)
    Given the kernel model in app/src/Studio/Kernel.lex.tex
    When prism-code check has Lean's kernel prove Studio.Kernel.refuses_a_kernel_that_does_not_follow_the_current_one
    Then the kernel derived from another than the current kernel is refused
    And prism-code build replays that request, answered with that answer

  @VS-285 @build @rejects
  Scenario: Verdant depends only on Verdant (REQ-PRISM-ID-PRIMARY) and the Observer maintains the kernel (REQ-KERNEL-MAINTAINER), so Studio.Kernel refuses a kernel verified by anything but the current kernel's Observer, naming the verifier
    Given the kernel model in app/src/Studio/Kernel.lex.tex
    When prism-code check has Lean's kernel prove Studio.Kernel.refuses_a_kernel_verified_outside_the_kernel
    Then the kernel verified outside the kernel is refused
    And prism-code build replays that request, answered with that answer

  @VS-286 @build @rejects
  Scenario: The kernel has one genesis, so Studio.Kernel refuses a kernel that names no parent once the kernel exists, naming the current kernel
    Given the kernel model in app/src/Studio/Kernel.lex.tex
    When prism-code check has Lean's kernel prove Studio.Kernel.refuses_a_second_genesis
    Then the second genesis is refused
    And prism-code build replays that request, answered with that answer
