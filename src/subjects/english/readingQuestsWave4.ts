import type { ReadingQuestSet } from '../../core/readingTypes';

/**
 * Wave 4: English Paired Passages (200–400 words each) + Two-Part Evidence Reading Sets
 * 2 G5–G6 sets · 4 long passages · 12 questions (including Paired-Text Comparison & Two-Part Evidence).
 * Isolated in lazy leaf chunk `subject-english-wave4`.
 */
export const WAVE4_ENGLISH_READING_QUESTS: ReadingQuestSet[] = [
  {
    id: 'en-read-w4-paired-ocean',
    subjectId: 'english',
    tier: 4,
    title: 'Paired Passages: Rebuilding Coral Reefs',
    shortTag: 'Paired · Reefs',
    accentHex: '#0284C7',
    bgHex: '#F0F9FF',
    emblemCollectibleId: 'twwl-salmon-sprite',
    passages: [
      {
        id: 'en-rp-w4-ocean-1',
        title: 'Text 1: Underwater Coral Nurseries of Kenting',
        sentences: [
          'Along the sunlit southern coast of Taiwan, marine biologists in Kenting are growing coral the way farmers raise delicate seedlings. After severe summer heatwaves and powerful typhoons snapped branching corals into pale rubble, natural recovery slowed to a crawl. Rather than waiting decades for reefs to heal alone, dive teams began gathering tiny broken coral fragments that would otherwise tumble into deep sand and perish.',
          'Scientists attach each rescued nubbin to suspended PVC "coral trees" floating several meters above the seabed. Hanging in open current keeps hungry snails away while bathing every branch in clean, moving seawater rich with microscopic algae. Within nine months, a thumb-sized fragment often doubles in width, forming a sturdy colony ready for transplanting.',
          'Outplanting day requires patience and waterproof epoxy putty. Divers gently scrub bare limestone ledges free of smothering seaweed before cementing dozens of nursery corals onto the reef floor. Because the team mixes heat-tolerant parent colonies with fast-growing species, the restored patches have shown higher survival rates during warm autumn currents than single-species gardens.',
          'Still, researchers remind visitors that coral farming is a bridge rather than a magic cure. Nurseries can jump-start damaged bays and shelter juvenile clownfish, yet lasting recovery still depends on reducing coastal runoff and slowing ocean warming across the globe.',
        ],
        spotlightVocab: [
          { word: 'perish', hint: 'die or be destroyed' },
          { word: 'transplanting', hint: 'moving a living plant or coral to a new growing site' },
          { word: 'heat-tolerant', hint: 'able to survive warmer temperatures without bleaching' },
        ],
        questions: [
          {
            id: 'en-rq-w4-ocean-1-q1',
            skillTag: 'Main Idea',
            prompt: 'Part A: What is the central claim of Text 1 about coral nurseries in Kenting?',
            choices: [
              'Coral nurseries speed reef healing while still needing cleaner oceans',
              'Suspended PVC coral trees completely block summer typhoons from southern bays',
              'Divers should plant only one fast-growing coral species on every limestone reef',
              'Broken coral fragments grow fastest under deep coastal sand',
            ],
            correctIndex: 0,
            explanation: 'Text 1 explains how nurseries jump-start coral growth while concluding that lasting recovery still requires cutting runoff and ocean warming.',
          },
          {
            id: 'en-rq-w4-ocean-1-q2',
            skillTag: 'Text Evidence',
            prompt: 'Part B (Two-Part Evidence): Which detail from Text 1 best proves that nurseries alone cannot solve the reef crisis?',
            choices: [
              'Divers tie broken coral fragments onto floating PVC trees above the sandy seabed',
              'Nurseries are only a bridge; lasting healing still needs less runoff and warming',
              'A thumb-sized coral branch doubles in width in nine months',
              'Marine teams carefully scrub smothering seaweed off limestone ledges before planting',
            ],
            correctIndex: 1,
            explanation: 'The final paragraph directly states that coral farming is a bridge rather than a magic cure and depends on curbing runoff and warming.',
          },
          {
            id: 'en-rq-w4-ocean-1-q3',
            skillTag: 'Cause & Effect',
            prompt: 'Why do scientists suspend coral fragments on floating "trees" instead of leaving them on the sandy floor?',
            choices: [
              'So passing boats can easily count the branches from above',
              'So juvenile clownfish cannot nibble on bare limestone ledges below',
              'To keep snails away and bathe corals in clean moving water',
              'To block bright midday sunlight from reaching the algae inside',
            ],
            correctIndex: 2,
            explanation: 'Paragraph 2 explains that hanging in open current protects fragments from snails while supplying clean, moving water.',
          },
        ],
      },
      {
        id: 'en-rp-w4-ocean-2',
        title: 'Text 2: Engineering 3D-Printed Artificial Reefs',
        sentences: [
          'While coral farmers nurture living branches, ocean engineers are testing a second strategy: printing textured artificial reefs out of marine-safe clay and porous concrete. Unlike smooth seawalls that repel sea life, 3D-printed ceramic tiles mimic the jagged ridges, tiny caves, and shaded tunnels of ancient limestone reefs. Within weeks of placement on barren silt, drifting barnacles, sponges, and free-swimming coral larvae settle onto the rough grooves.',
          'In Hong Kong and coastal Taiwan, pilot clusters of hexagonal terracotta tiles have transformed flat, mud-covered harbors into lively marine neighborhoods. Engineers carefully angle each ridge to slow rushing currents just enough for tiny crab and fish larvae to take hold without suffocating under fine sediment. Underwater cameras later recorded triple the number of reef fish species compared with nearby unprinted seafloor plots.',
          'Unlike floating coral nurseries, engineered tiles do not require divers to tie and prune individual fragments every month. Once lowered by crane onto the seabed, the ceramic frames immediately provide hiding spaces for shrimp and small gobies while waiting for natural coral spores to anchor on their own.',
          'Even enthusiastic engineers acknowledge a clear trade-off: clay tiles create instant housing, yet concrete production carries a carbon footprint and bare tiles take years to match the biodiversity of living coral colonies. Many coastal planners now recommend pairing 3D-printed reef bases with nursery-grown corals from programs like Kenting’s.',
        ],
        spotlightVocab: [
          { word: 'porous', hint: 'full of tiny holes that let water and tiny organisms grip' },
          { word: 'sediment', hint: 'fine sand or mud settling at the bottom of water' },
          { word: 'biodiversity', hint: 'the variety of different living species in one habitat' },
        ],
        questions: [
          {
            id: 'en-rq-w4-ocean-2-q1',
            skillTag: 'Compare & Contrast',
            prompt: 'Paired Passage Question: How does the main approach in Text 2 differ from Text 1?',
            choices: [
              'Text 2 argues reefs cannot survive near harbors, whereas Text 1 studies deep ocean trenches',
              'Text 2 builds textured clay habitats for marine life, whereas Text 1 farms live coral first',
              'Text 2 relies solely on scuba volunteers, whereas Text 1 uses automated cranes',
              'Text 2 forbids combining engineering with biology, whereas Text 1 rejects natural reef growth',
            ],
            correctIndex: 1,
            explanation: 'Text 1 farms living coral fragments on floating trees, whereas Text 2 engineers textured 3D-printed ceramic tiles that invite marine life to settle.',
          },
          {
            id: 'en-rq-w4-ocean-2-q2',
            skillTag: 'Inference',
            prompt: 'Part A (Paired Synthesis): What shared conclusion do BOTH Text 1 and Text 2 reach by their final paragraphs?',
            choices: [
              'No single tool cures reefs alone, so combining strategies works best',
              'Artificial clay tiles have completely replaced living coral nurseries in Asia',
              'Underwater cameras frighten juvenile fish away from new reefs',
              'Smooth concrete seawalls shelter more sponges than jagged limestone caves',
            ],
            correctIndex: 0,
            explanation: 'Both texts stress limitations of a single method and highlight combining approaches (clean oceans + nurseries + engineered reef bases).',
          },
          {
            id: 'en-rq-w4-ocean-2-q3',
            skillTag: 'Text Evidence',
            prompt: 'Part B (Two-Part Evidence): Which sentence from Text 2 best supports the shared conclusion in Part A?',
            choices: [
              'Smooth seawalls tend to repel tiny marine organisms from attaching',
              'Hexagonal terracotta tiles were lowered onto flat harbor floors',
              'Engineers angled every ridge carefully so fine harbor sediment would not suffocate larvae',
              'Coastal planners recommend pairing 3D-printed bases with nursery-grown corals',
            ],
            correctIndex: 3,
            explanation: 'That sentence explicitly recommends combining engineered 3D-printed bases with nursery-grown corals like Kenting’s.',
          },
        ],
      },
    ],
  },
  {
    id: 'en-read-w4-paired-cities',
    subjectId: 'english',
    tier: 5,
    title: 'Paired Passages: Greening Crowded Cities',
    shortTag: 'Paired · Cities',
    accentHex: '#047857',
    bgHex: '#ECFDF5',
    emblemCollectibleId: 'twwl-tung-owl',
    passages: [
      {
        id: 'en-rp-w4-city-1',
        title: 'Text 1: Vertical Forests Rising Into the Sky',
        sentences: [
          'In densely packed metropolises from Milan to Taipei, open land for sprawling parks is scarce and extraordinarily expensive. Architects searching for a bold answer turned their gaze upward, designing "vertical forests"—high-rise apartment towers wrapped in cantilevered concrete balconies that support hundreds of full-sized trees and thousands of cascading shrubs.',
          'Proponents highlight measurable climate benefits packed into a small footprint. Thick foliage shades glass windows from harsh afternoon glare, trimming summer air-conditioning demand by nearly a quarter in monitored units. Leaves also trap fine urban dust particles and buffer traffic roar, turning high-altitude balconies into calm refuges where songbirds nest twenty stories above busy boulevards.',
          'Creating a woodland in the sky demands remarkable engineering behind the scenes. Structural beams must be reinforced with extra steel to bear the weight of water-soaked soil and wind-whipped trunks during typhoon gusts. Automated drip-irrigation pipes recycle filtered gray water from kitchen sinks, while trained arborists rappel down the facade twice a year like mountain climbers to prune overgrown branches safely.',
          'To supporters, vertical forests prove that cities need not choose between tall housing and living nature. Even when every ground-level lot is occupied, architecture itself can weave shade, oxygen, and wildlife directly into the skyline.',
        ],
        spotlightVocab: [
          { word: 'cantilevered', hint: 'projecting outward and supported firmly at only one end' },
          { word: 'arborists', hint: 'tree-care specialists trained to prune and protect trees' },
          { word: 'footprint', hint: 'the amount of ground space a building occupies' },
        ],
        questions: [
          {
            id: 'en-rq-w4-city-1-q1',
            skillTag: 'Main Idea',
            prompt: 'Part A: What is the author’s main claim about vertical forests in Text 1?',
            choices: [
              'They require far less steel than traditional brick apartments',
              'They add cooling shade and habitats without needing ground land',
              'They eliminate all professional tree care once concrete balconies are built',
              'They completely replace public sidewalks and crowded school playgrounds',
            ],
            correctIndex: 1,
            explanation: 'Text 1 argues that vertical forests bring shade, cleaner air, and habitats into dense cities where ground space is scarce.',
          },
          {
            id: 'en-rq-w4-city-1-q2',
            skillTag: 'Text Evidence',
            prompt: 'Part B (Two-Part Evidence): Which detail from Text 1 shows that vertical forests demand complex engineering?',
            choices: [
              'Songbirds occasionally nest on sunny balconies twenty stories high',
              'Open park land in dense cities like Milan and Taipei is scarce and extraordinarily costly',
              'Beams need extra steel for wet soil, and arborists rappel down to prune',
              'Thick green foliage helps soften loud traffic noise along busy downtown city boulevards',
            ],
            correctIndex: 2,
            explanation: 'Paragraph 3 details reinforced steel beams, gray-water irrigation, and rappelling arborists needed to keep sky trees safe.',
          },
          {
            id: 'en-rq-w4-city-1-q3',
            skillTag: 'Context Clues',
            prompt: 'In paragraph 2, what does the phrase "buffer traffic roar" most nearly mean?',
            choices: [
              'Measure exact car speeds with sensors',
              'Record city sounds for music studios',
              'Double the volume of street horns',
              'Soften and reduce loud street noise',
            ],
            correctIndex: 3,
            explanation: 'Turning balconies into calm refuges shows that "buffer" means cushioning or reducing the loud roar of traffic.',
          },
        ],
      },
      {
        id: 'en-rp-w4-city-2',
        title: 'Text 2: Why Neighborhood Pocket Parks Matter More',
        sentences: [
          'Tree-covered luxury skyscrapers make dazzling magazine covers, yet many experienced urban planners question whether vertical forests truly serve everyday city residents. Adding heavy reinforced concrete balconies, deep steel cabling, and specialized rope-access maintenance crews drives both construction budgets and monthly upkeep fees sky-high. As a result, most units remain affordable only to wealthy buyers, effectively locking the wider public out of the greenery.',
          'Critics also point to an overlooked carbon equation hiding behind those lush photographs. Manufacturing extra structural steel and thick waterproof concrete slabs releases substantial greenhouse gases long before a single sapling takes root in a planter box. Environmental researchers calculate that high-rise balcony trees can take several decades merely to offset the extra construction emissions required to hold them safely aloft.',
          'Instead, neighborhood advocates champion humble "pocket parks"—tiny quarter-acre lots carved from vacant corners, widened shaded sidewalks, and schoolyard rain gardens. Planting native street trees directly in natural earth costs a small fraction of a sky tower, requires no rappelling arborists, and lowers scorching pavement temperatures for every pedestrian, delivery rider, and grandparent strolling past.',
          'Pocket parks may look far less futuristic than forested skyscrapers, yet they deliver something private balconies cannot: welcoming open benches where neighbors actually meet and children play together. True urban sustainability, planners argue, begins right at street level where everyone can share the cool afternoon shade.',
        ],
        spotlightVocab: [
          { word: 'offset', hint: 'balance out or cancel an earlier negative effect' },
          { word: 'vacant', hint: 'empty and not currently being used' },
          { word: 'pedestrian', hint: 'a person traveling on foot along a street' },
        ],
        questions: [
          {
            id: 'en-rq-w4-city-2-q1',
            skillTag: 'Compare & Contrast',
            prompt: 'Paired Passage Question: How does Text 2 directly challenge an engineering feature praised in Text 1?',
            choices: [
              'Extra steel and concrete balconies raise costs and carbon emissions',
              'Balcony songbirds refuse to fly higher than the third floor of any tower',
              'Cities still have unlimited cheap vacant land for giant national forests',
              'Leafy balcony trees make summer glass apartments much hotter',
            ],
            correctIndex: 0,
            explanation: 'While Text 1 praises reinforced steel beams and rappelling arborists as clever engineering, Text 2 points out their high cost and carbon emissions.',
          },
          {
            id: 'en-rq-w4-city-2-q2',
            skillTag: 'Point of View',
            prompt: 'Part A: According to Text 2, what is the biggest social advantage of pocket parks over vertical forests?',
            choices: [
              'Pocket parks look more futuristic on international architecture magazines',
              'Pocket parks give every neighbor free shade and shared gathering space',
              'Pocket parks recycle kitchen sink gray water through automated steel pipes',
              'Pocket parks require rope teams to trim tall branches each year',
            ],
            correctIndex: 1,
            explanation: 'Text 2 emphasizes that street-level pocket parks cool the pavement for everyone and give neighbors open benches to meet.',
          },
          {
            id: 'en-rq-w4-city-2-q3',
            skillTag: 'Text Evidence',
            prompt: 'Part B (Two-Part Evidence): Which sentence from Text 2 best supports the answer to Part A?',
            choices: [
              'Tree-covered skyscrapers often appear on dazzling magazine covers',
              'High-rise balcony trees may take several decades to offset extra concrete emissions',
              'Pocket parks deliver open benches where neighbors meet and share shade',
              'Vacant urban corners are commonly found near crowded downtown districts',
            ],
            correctIndex: 2,
            explanation: 'The concluding paragraph directly links pocket parks to open shared benches and street-level shade accessible to all.',
          },
        ],
      },
    ],
  },
];
