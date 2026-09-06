# O3DE PROBE CLASSIFICATION PATTERNS — single source of truth.
#
# These are sourced by tools/probe-o3de.sh AND by tools/probe-classify.selftest.sh,
# so the patterns the probe judges with are exactly the patterns the self-test
# exercises. Two copies would drift, and a drifted classifier is how a probe
# reports a verdict its evidence does not support.
#
# EVERY pattern below was written against REAL CAPTURED OUTPUT in
# tools/fixtures/o3de/, not invented. Three classifier misses got us here:
#
#   run 34035001071  `-type f` missed a symlink   -> the engine was on disk
#   run 34036480265  tested the Qt GUI launcher   -> a window, not a renderer
#   run 34038086434  `rhi.*loaded` vs "load module:...RHI"  -> words reversed
#
# The one exception is P_RHI_DEVICE, whose fixture is SYNTHETIC and says so:
# no run has yet produced device initialisation, so there is no real text to
# match. That is recorded as a known gap rather than disguised as evidence.

# The engine's framework is talking — not merely its own path echoed back.
P_FRAMEWORK='ComponentApplicationLifecycle|BatchApplicationManager|SettingsRegistry|AzFramework|AzCore|AZ::|Trace::(Error|Warning|Assert)|AssetProcessor:|--regset|--project-path'

# A Qt window failed to open. Says nothing about the renderer.
P_QT='qt\.qpa|could not connect to display|no qt platform plugin|failed to start because no qt'

# RHI shared objects loaded. REAL, and insufficient: the DX12 and Metal
# BUILDER modules load on Linux because they compile shaders per target
# platform. This is the asset-build side of the RHI, not a rendering device.
P_RHI_MODULES='libAtom_RHI[^[:space:]]*\.so'

# A rendering device/system actually initialised. THE row that matters.
P_RHI_DEVICE='RHISystem|RHI::Device|creating.*rhi.*device|null.*device.*(created|initialis|initializ)|device.*created.*null|selected rhi|rhi backend.*null'

# Which backend the device came up on. A device on the NULL backend answers
# "can it run headless"; a device on Vulkan answers something else entirely and
# would mean --rhi=null was ignored. Kept separate so the two can never be
# reported as the same finding.
P_RHI_NULL='null.*(rhi|device|backend)|rhi.*null|libAtom_RHI_Null'
P_RHI_REAL='vulkan.*(device|instance).*(created|initialis|initializ)|physical device.*selected|RHI_Vulkan.*Private'

# An explicit GPU-less refusal. A genuine engine verdict; outranks everything.
P_RHI_REFUSED='no (compatible )?(gpu|vulkan|physical device)|failed to (create|initialize|initialise) (a )?(device|rhi|vulkan)|no supported rhi|unable to create.*device'

# A component could not activate because a required SERVICE is absent. This is
# neither an RHI refusal nor a crash of the engine's own making: it says a
# dependency the component needs was never registered. Run 34042394415 hit it
# with AtomViewportDisplayInfoSystemComponent, which wants a viewport service
# that has no window system to register against. Kept separate because
# "missing service" and "no GPU" are different answers with different fixes.
P_MODULE_ACTIVATION='Modules Entities cannot be activated|missing another required service|HandleDependencySortError'

# The probe handed a binary arguments it does not accept. A harness defect, and
# it must never be read as an engine result.
P_BAD_ARGS='Fail to open shared library|FAILED to load library|unrecognized option|unknown argument|Returning code: 10[0-9]'

# Runner too small. A resource limit, not a headless-viability answer.
P_RUNNER='requires .*(4|four) .*cores|insufficient (memory|cores)|out of memory|cannot allocate'

# Lines worth keeping as evidence regardless of how they classify.
P_EVIDENCE='rhi|atom|device|vulkan|renderer'
