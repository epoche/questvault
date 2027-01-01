import type { EnglishChapterSeries } from './englishChapterTypes';

/**
 * Wave 3 — Grade 6 (tier: 5) English Chapter Novel (1 series × 5 episodes = 15 Qs)
 * "The Lighthouse Cipher" — A coastal science mystery featuring Fresnel optics,
 * Morse-light patterns, tide tables, and collaborative problem-solving.
 * Split into dedicated leaf chunk `subject-english-g6-exp`.
 */
export const ENGLISH_CHAPTER_SERIES_GRADE6: EnglishChapterSeries[] = [
  {
    id: 'en-ch-g6-lighthouse',
    tier: 5,
    title: 'The Lighthouse Cipher',
    subtitle: 'Can Clara decode a century-old coastal beacon log before the harbor museum closes its archive?',
    genreTag: 'Science Mystery',
    accentHex: '#0369A1',
    bgHex: '#F0F9FF',
    emblemCollectibleId: 'deepsea-lantern-angler',
    synopsis:
      'Visiting her marine-biologist aunt on Foghorn Point for summer break, sixth-grader Clara discovers a brass notebook wedged behind a retired Fresnel lens. Inside is an 1898 lighthouse keeper’s cipher pointing to a hidden tidal time capsule—if Clara and her new friend Owen can decipher light intervals, ocean tides, and star bearings before the storm tide rises.',
    episodes: [
      {
        id: 'en-ch-g6-lighthouse-ep1',
        episodeNumber: 1,
        title: 'The Brass Notebook Behind the Lens',
        cliffhanger:
          'Why did the keeper draw three concentric rings around the lighthouse beam—and what do the numbers 4-2-4 beneath them mean?',
        paragraphs: [
          'Salt mist clung to the iron railing as Clara climbed the ninety-six spiral steps of Old Foghorn Point Lighthouse. Her aunt, Dr. Lin, was cataloging historic coastal instruments before the harbor museum moved its archive to the mainland.',
          'At the top of the tower stood a gleaming glass beehive taller than Clara: a retired Fresnel lens made of stacked prisms that once bent a single oil flame into a beam visible eighteen miles at sea. While dusting the wooden pedestal beneath it, Clara’s brush snagged on a loose mahogany panel.',
          'Tucked inside the hollow cavity lay a tarnished brass notebook dated August 1898. On the first page, Keeper Elias Finch had sketched the rocky cove in delicate ink and written a neat inscription: “When the autumn king tide retreats, follow the steady flash to what endures.”',
          'Owen, the museum’s junior volunteer, peered over Clara’s shoulder and tapped the final diagram—three concentric rings labeled 4-2-4. “Every lighthouse has its own flash signature,” Owen whispered. “That sequence isn’t decoration. It’s a cipher.”',
        ],
        keyVocab: [
          {
            word: 'prisms',
            meaning: 'transparent glass blocks with angled faces that bend or split light',
          },
          {
            word: 'tarnished',
            meaning: 'dulled or darkened on the surface from exposure to air and moisture',
          },
          {
            word: 'inscription',
            meaning: 'words carefully written or engraved on an object or inside a book',
          },
        ],
        questions: [
          {
            id: 'en-ch-g6-lighthouse-ep1-q1',
            skillTag: 'Detail',
            prompt: 'How did the retired Fresnel lens help ships far out at sea?',
            choices: [
              'Its prisms focused one flame into a far-reaching beam',
              'It used roof solar batteries to transmit radio alerts to nearby fishing vessels',
              'It reflected pale moonlight downward to warm the lighthouse spiral staircase',
              'It sounded a booming brass foghorn whenever storm clouds rolled across the bay',
            ],
            correctIndex: 0,
            explanation:
              'Paragraph 2 explains that the Fresnel lens was made of stacked prisms that bent a single oil flame into a beam visible eighteen miles at sea.',
          },
          {
            id: 'en-ch-g6-lighthouse-ep1-q2',
            skillTag: 'Vocabulary',
            prompt: 'Based on paragraph 3, what does "tarnished" tell you about the brass notebook?',
            choices: [
              'It had been freshly polished and waxed the morning before Clara arrived',
              'Its metal cover had dulled and darkened with age',
              'Its thick paper pages were completely soaked through by winter rainwater',
              'It had been sealed tightly inside a heavy iron treasure chest underwater',
            ],
            correctIndex: 1,
            explanation:
              'Hidden inside a coastal lighthouse since 1898, the brass cover had dulled and darkened from time and sea air—"tarnished."',
          },
          {
            id: 'en-ch-g6-lighthouse-ep1-q3',
            skillTag: 'Inference',
            prompt: 'Why does Owen believe the numbers 4-2-4 are a cipher rather than mere decoration?',
            choices: [
              'Because museum cataloging rules forbid decorative sketches in keeper notebooks',
              'Because lighthouse keepers always numbered every spiral stair step by fours',
              'Lighthouses use unique timed flash sequences to identify themselves',
              'Because 4-2-4 is Dr. Lin’s private padlock combination for the museum gate',
            ],
            correctIndex: 2,
            explanation:
              'Owen connects the 4-2-4 diagram to real maritime practice: each lighthouse broadcasts a unique timed light signature so sailors know which coast they are approaching.',
          },
        ],
      },
      {
        id: 'en-ch-g6-lighthouse-ep2',
        episodeNumber: 2,
        title: 'Counting Seconds in the Fog',
        cliffhanger:
          'When Clara lined up the decoded letters, they spelled NORTH ARCH—a sea cave that vanished underwater twice every day.',
        paragraphs: [
          'Downstairs in Dr. Lin’s cramped study, Clara spread the 1898 logbook beside a modern nautical chart. Most pages recorded routine weather notes—barometer readings, wind gusts, and passing schooners—yet twelve margin entries carried tiny dots and dashes beside timestamps.',
          '“Look at the intervals,” Clara said, tracing a ruler down the column. “Four seconds of light, two seconds of dark, four seconds of light—just like the 4-2-4 diagram. Only the entries with that exact rhythm have underlined letters.”',
          'Owen grabbed a yellow legal pad and began transcribing each underlined character in chronological order. At first the letters looked like scrambled gibberish: N-O-R-T-H-A-R-C-H. Then Owen drew a slash right down the middle.',
          '“North Arch!” Clara gasped, pointing to a jagged headland on the nautical chart. Dr. Lin glanced over her spectacles and frowned gently. “Careful, you two. The sea arch at North Headland only exposes its dry gravel floor during an unusually low spring tide.”',
        ],
        keyVocab: [
          {
            word: 'nautical',
            meaning: 'relating to sailing, ships, or navigating on the sea',
          },
          {
            word: 'transcribing',
            meaning: 'writing down or copying information carefully from one source to another',
          },
          {
            word: 'chronological',
            meaning: 'arranged in the exact order in which events happened in time',
          },
        ],
        questions: [
          {
            id: 'en-ch-g6-lighthouse-ep2-q1',
            skillTag: 'Detail',
            prompt: 'How did Clara distinguish the coded logbook entries from ordinary weather records?',
            choices: [
              'They were written neatly in bright crimson ink across the back leather cover',
              'They matched the 4-2-4 flash rhythm and held underlined letters',
              'They appeared strictly on freezing snowy mornings during December storms',
              'They were signed at the bottom by Dr. Lin instead of Keeper Elias Finch',
            ],
            correctIndex: 1,
            explanation:
              'Paragraph 2 shows Clara noticing that only the entries matching the 4-2-4 light/dark rhythm contained underlined letters.',
          },
          {
            id: 'en-ch-g6-lighthouse-ep2-q2',
            skillTag: 'Vocabulary',
            prompt: 'Why was it important for Owen to list the letters in "chronological" order?',
            choices: [
              'So the margin letters appeared alphabetically from A through Z down the page',
              'So the entries were sorted cleanly by faded blue and black ink color',
              'So the letters followed exact date order to reveal the message',
              'So the shortest maritime words appeared together at the bottom of the pad',
            ],
            correctIndex: 2,
            explanation:
              '"Chronological" means in time order—following the dates in sequence revealed the exact spelling NORTH ARCH.',
          },
          {
            id: 'en-ch-g6-lighthouse-ep2-q3',
            skillTag: 'Main Idea',
            prompt: 'What new obstacle does Dr. Lin’s warning introduce at the end of Episode 2?',
            choices: [
              'The brass notebook is missing its final two weather pages from August',
              'North Arch stays flooded except during a rare low spring tide',
              'Owen has to board the afternoon ferry back to the mainland before sunset',
              'The harbor museum refuses to let visiting students borrow nautical charts',
            ],
            correctIndex: 1,
            explanation:
              'Dr. Lin warns that North Arch’s floor is only dry during an unusually low spring tide, creating a strict time window for the search.',
          },
        ],
      },
      {
        id: 'en-ch-g6-lighthouse-ep3',
        episodeNumber: 3,
        title: 'Racing the Lunar Tide Table',
        cliffhanger:
          'Halfway across the glistening tide flats, Clara spotted a bronze compass rose bolted straight into the basalt cliff—with one arrow snapped clean off.',
        paragraphs: [
          'That evening, Dr. Lin taught Clara and Owen how to read the harbor tide table. “Because the moon’s gravity pulls Earth’s oceans into a bulge, tides rise and fall roughly twice a day,” she explained. “Tomorrow morning, the full moon aligns with the sun, creating a spring tide—our lowest low water of the entire month at 7:42 AM.”',
          'Clara circled 7:42 AM in pencil and set a strict turnaround rule: they would leave the arch no later than 8:15 AM, long before incoming waves could cut off the narrow shingle trail. Dr. Lin agreed to walk along as their safety partner, carrying a marine radio and a waterproof flashlight.',
          'At dawn, the cove looked transformed. Kelp forests lay flat across wet boulders, and purple sea stars clung to shadowed crevices. The trio picked their way carefully across slippery barnacles until the towering stone vault of North Arch rose ahead.',
          'Inside the cool cavern, Clara swept her flashlight beam across the dark volcanic basalt. Five feet above the pebble floor sat a weathered bronze compass rose hammered straight into the rock—but the pointer indicating northeast had been snapped off by a century of winter surf.',
        ],
        keyVocab: [
          {
            word: 'aligns',
            meaning: 'lines up in a straight path or matching position with something else',
          },
          {
            word: 'crevices',
            meaning: 'narrow cracks or openings inside rock or walls',
          },
          {
            word: 'basalt',
            meaning: 'a dark, dense volcanic rock often found along rocky coastlines',
          },
        ],
        questions: [
          {
            id: 'en-ch-g6-lighthouse-ep3-q1',
            skillTag: 'Detail',
            prompt: 'According to Dr. Lin, what causes an extra-low spring tide?',
            choices: [
              'Strong summer thunderstorms pushing ocean waves toward the lighthouse cliff',
              'The full moon and sun lining up to combine gravity',
              'Melting polar icebergs drifting southward into the quiet harbor channel',
              'Heavy cargo vessels passing rapidly past the rocky headland at dawn',
            ],
            correctIndex: 1,
            explanation:
              'Paragraph 1 states that when the full moon aligns with the sun, their combined gravitational pull produces a spring tide with unusually low water.',
          },
          {
            id: 'en-ch-g6-lighthouse-ep3-q2',
            skillTag: 'Character',
            prompt: 'What does setting an 8:15 AM turnaround rule show about Clara?',
            choices: [
              'She is nervous about exploring caves and wants to quit early',
              'She plans responsibly and puts safety ahead of curiosity',
              'She forgot how to read the numbers on the harbor tide table',
              'She wants to race Owen back to the museum breakfast table',
            ],
            correctIndex: 1,
            explanation:
              'Even though Clara is excited to solve the mystery, she builds in a generous safety margin before the tide turns and brings Dr. Lin along.',
          },
          {
            id: 'en-ch-g6-lighthouse-ep3-q3',
            skillTag: 'Inference',
            prompt: 'Why is the snapped northeast arrow on the bronze compass rose an important clue?',
            choices: [
              'It proves no human visitor has ever stepped inside North Arch before today',
              'Keeper Finch bolted it there to mark a specific direction',
              'It warns geologists that the basalt cavern wall is about to collapse',
              'It helps local sailors measure wind speed whistling through the sea cave',
            ],
            correctIndex: 1,
            explanation:
              'Bolting a permanent bronze compass rose inside a tidal sea arch indicates a deliberate directional marker left by the keeper—even though waves broke one arm.',
          },
        ],
      },
      {
        id: 'en-ch-g6-lighthouse-ep4',
        episodeNumber: 4,
        title: 'Mirror Beam and True Bearing',
        cliffhanger:
          'When the reflected sunlight touched the shadowed ledge, a tiny copper ring glinted between two wedged stones.',
        paragraphs: [
          '“Wait—don’t guess where the broken arrow pointed!” Owen called out, flipping open the brass notebook to Keeper Finch’s cove sketch. Beneath the compass symbol was a neat note: “Align true north with the lantern tower; reflect dawn light forty-five degrees east.”',
          'Clara pulled a pocket compass and a small steel signaling mirror from her daypack. As she remembered from her sixth-grade science unit on light, the angle of reflection always equals the angle of incidence. Standing squarely in front of the bronze rose, she oriented true north toward the distant white tower visible through the arch’s mouth.',
          '“Got it!” Clara said. Forty-five degrees east of north was exact northeast—the very arm the ocean had snapped away. She angled the steel mirror to catch a crisp shaft of morning sunlight slicing through the cave entrance and steered the bright oval patch along the northeast bearing.',
          'The beam danced across damp moss, climbed a narrow basalt shelf above the high-tide line, and suddenly sparked with warm orange fire. Nestled inside a mortar-sealed nook sat a heavy copper ring fastened to an octagonal lid.',
        ],
        keyVocab: [
          {
            word: 'oriented',
            meaning: 'positioned or adjusted accurately in relation to compass directions',
          },
          {
            word: 'incidence',
            meaning: 'the angle or path at which a ray of light strikes a surface',
          },
          {
            word: 'octagonal',
            meaning: 'shaped like a polygon with eight straight sides',
          },
        ],
        questions: [
          {
            id: 'en-ch-g6-lighthouse-ep4-q1',
            skillTag: 'Detail',
            prompt: 'How did Clara figure out the missing compass direction despite the broken bronze arrow?',
            choices: [
              'She searched every wet basalt crack along the cave floor by hand',
              'She aligned true north with the tower and measured 45° east',
              'She asked Dr. Lin to dive deep beneath the chilly tide pools',
              'She glued the snapped bronze arrow back onto the rock wall',
            ],
            correctIndex: 1,
            explanation:
              'By pairing the notebook’s instructions with her pocket compass, Clara aligned true north toward the tower and measured 45° east—exact northeast.',
          },
          {
            id: 'en-ch-g6-lighthouse-ep4-q2',
            skillTag: 'Vocabulary',
            prompt: 'In paragraph 4, what shape is the hidden lid Clara’s mirror beam uncovers?',
            choices: [
              'A perfect circle with no straight edges',
              'A four-sided square frame',
              'An eight-sided polygon',
              'A three-sided triangle',
            ],
            correctIndex: 2,
            explanation:
              '"Octagonal" comes from the Greek root octa- ("eight") and -gon ("angle/side"), meaning eight-sided.',
          },
          {
            id: 'en-ch-g6-lighthouse-ep4-q3',
            skillTag: 'Inference',
            prompt: 'Why did Keeper Finch choose a ledge ABOVE the high-tide line for the hidden nook?',
            choices: [
              'To keep seawater from flooding or rusting the container',
              'So curious shore crabs could easily climb up and pry open the lid',
              'Because the lantern keeper was too short to reach the pebble floor',
              'So bright summer sunlight could never enter the front of the sea cave',
            ],
            correctIndex: 0,
            explanation:
              'Placing the mortar-sealed nook above the high-tide mark protected its contents from a century of salt water and crashing surf.',
          },
        ],
      },
      {
        id: 'en-ch-g6-lighthouse-ep5',
        episodeNumber: 5,
        title: 'What Endures',
        cliffhanger: undefined,
        paragraphs: [
          'With six minutes left before their 8:15 AM turnaround, Dr. Lin helped Clara ease the octagonal copper cylinder from its dry stone niche. As the first white-crested swells slapped the outer boulders, the three hurried smoothly back along the shingle trail to safety on the bluff.',
          'Back at the harbor museum’s sunlit worktable, Dr. Lin gently unsealed the beeswax gasket. Inside lay no gold coins, yet Clara’s breath caught anyway: pressed seaweed specimens still holding hints of crimson, hand-drawn charts of 1898 kelp beds, and a folded linen letter addressed “To Future Stewards of Foghorn Point.”',
          'Clara read Elias Finch’s closing lines aloud: “Storms reshape rock and timber, but careful records help tomorrow’s scientists measure how our ocean changes. Compare my tide-pool drawings with your own century’s coast.” Dr. Lin’s eyes shone—comparing 1898 kelp maps with today’s satellite surveys would give coastal biologists a priceless baseline of ocean health.',
          'That afternoon, the museum curator invited Clara and Owen to help design the new exhibit panel titled “The Lighthouse Cipher.” Looking out from the lantern gallery across the sparkling bay, Clara smiled—she now understood why the keeper had called his gift “what endures.”',
        ],
        keyVocab: [
          {
            word: 'specimens',
            meaning: 'individual samples collected for scientific study or museum display',
          },
          {
            word: 'stewards',
            meaning: 'people who take responsible care of something valuable for the future',
          },
          {
            word: 'baseline',
            meaning: 'a starting set of measurements used as a reference point for later comparisons',
          },
        ],
        questions: [
          {
            id: 'en-ch-g6-lighthouse-ep5-q1',
            skillTag: 'Main Idea',
            prompt: 'Why were Keeper Finch’s 1898 seaweed specimens and kelp charts more valuable than gold coins to Dr. Lin?',
            choices: [
              'They could be sold at an international antique auction to pay museum rent',
              'They gave scientists an 1898 baseline to track ocean changes',
              'They revealed a secret shipping shortcut for large cargo ferries crossing the bay',
              'They proved that rocky Foghorn Point never experienced strong winter storms',
            ],
            correctIndex: 1,
            explanation:
              'Paragraph 3 explains that comparing Elias Finch’s 1898 kelp maps with modern surveys provides a priceless historical baseline of ocean health.',
          },
          {
            id: 'en-ch-g6-lighthouse-ep5-q2',
            skillTag: 'Vocabulary',
            prompt: 'Who did Keeper Finch mean when he addressed his letter to "Future Stewards of Foghorn Point"?',
            choices: [
              'Future caretakers who study and protect the coast',
              'Experienced ship captains searching for buried pirate treasure chests',
              'Local builders hired to demolish the historic coastal lighthouse tower',
              'Summer tourists visiting the sandy beach for only one quick afternoon',
            ],
            correctIndex: 0,
            explanation:
              'A "steward" is someone who cares for and protects a place or resource for future generations—just like Dr. Lin, Clara, and Owen.',
          },
          {
            id: 'en-ch-g6-lighthouse-ep5-q3',
            skillTag: 'Character',
            prompt: 'How do Clara’s actions across all five episodes reflect the theme of the story?',
            choices: [
              'She hid the copper cylinder away so nobody else at the museum could study it',
              'She used science, teamwork, and safety to share history with all',
              'She relied purely on lucky guesses instead of checking tide tables or compasses',
              'She decided to quit studying marine science after finding zero gold coins inside',
            ],
            correctIndex: 1,
            explanation:
              'Clara used optics, math, tide tables, teamwork with Owen and Dr. Lin, and strict safety rules—then helped share the discovery in the public museum.',
          },
        ],
      },
    ],
  },
];
