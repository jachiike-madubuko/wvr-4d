import type {
  BiomeId,
  BlockRole,
  BlockSubject,
  GradeLevel,
  ProblemChoice,
  WorldAvatarAppearance,
  WorldBlock,
  WorldStudent,
} from "./types";

/**
 * Locked Academic Core definition (independent of interest theme).
 * Adding a new grade or subject adds a core blueprint once, and interest
 * skins supply only the story context without altering the academic rigor.
 */
interface AcademicStopCore {
  id: string;
  role: BlockRole;
  subject: BlockSubject;
  standardCode: string;
  objective: string;
  answerType: "choice" | "short_answer";
}

interface BiomeStopSkin {
  title: string;
  dur?: number;
  videoId?: string;
  videoSrc?: string;
  storyFrames?: { atSec: number; caption: string }[];
  passage?: string[];
  instr: string;
  choices?: ProblemChoice[];
  expectedAnswer?: string;
  answerPlaceholder?: string;
  clues?: string[];
  cta: string;
}

interface BiomeGradeDeckSkin {
  lessonTitle: string;
  stops: Record<string, BiomeStopSkin>;
}

export const DEMO_STUDENT: WorldStudent = {
  id: "student-cosmo",
  firstName: "Cosmo",
};

export const DEMO_AVATAR: WorldAvatarAppearance = {
  face: "#eabf98",
  hair: "#2b1d16",
  shirt: "#3d6cff",
  ringColor: "#38bdf8",
  equipped: {
    head: { itemId: "helmet_01", variant: "" },
    back: { itemId: "cape_social", variant: "red" },
    feet: { itemId: "boots_streak", variant: "" },
  },
};

export const GRADE_LABELS: Record<GradeLevel, string> = {
  "2": "Grade 2",
  "3": "Grade 3",
  "4": "Grade 4",
};

export const GRADE_CORES: Record<GradeLevel, readonly AcademicStopCore[]> = {
  "2": [
    {
      id: "hook",
      role: "start",
      subject: "hook",
      standardCode: "RL.2.1",
      objective: "Watch the opening story hook to launch the mission",
      answerType: "choice",
    },
    {
      id: "ela",
      role: "check",
      subject: "ela",
      standardCode: "RF.2.3",
      objective: "Recognize high-frequency sight word 'blue'",
      answerType: "choice",
    },
    {
      id: "art",
      role: "try",
      subject: "art",
      standardCode: "2.G.A.3",
      objective: "Partition a whole shape into 2 equal halves",
      answerType: "choice",
    },
    {
      id: "math",
      role: "try",
      subject: "math",
      standardCode: "2.OA.B.2",
      objective: "Make 10 by combining equal parts and addends",
      answerType: "choice",
    },
    {
      id: "science",
      role: "next",
      subject: "science",
      standardCode: "2-PS1-1",
      objective: "Name an everyday material or object from observable clues",
      answerType: "short_answer",
    },
  ],
  "3": [
    {
      id: "hook",
      role: "start",
      subject: "hook",
      standardCode: "RI.3.1",
      objective: "Watch the mission story hook to frame the four-part challenge",
      answerType: "choice",
    },
    {
      id: "ela",
      role: "check",
      subject: "ela",
      standardCode: "RI.3.3",
      objective: "Identify cause and effect in a short informational passage",
      answerType: "choice",
    },
    {
      id: "art",
      role: "try",
      subject: "art",
      standardCode: "3.G.A.2",
      objective: "Partition a whole into 4 equal fourths",
      answerType: "choice",
    },
    {
      id: "math",
      role: "try",
      subject: "math",
      standardCode: "3.OA.A.1",
      objective: "Represent 24 using tens, ones, or equal groups",
      answerType: "choice",
    },
    {
      id: "science",
      role: "next",
      subject: "science",
      standardCode: "3-PS2-1",
      objective: "Identify a natural force or biological process from evidence",
      answerType: "short_answer",
    },
  ],
  "4": [
    {
      id: "hook",
      role: "start",
      subject: "hook",
      standardCode: "RI.4.2",
      objective: "Watch the story briefing to frame the engineering mission",
      answerType: "choice",
    },
    {
      id: "ela",
      role: "check",
      subject: "ela",
      standardCode: "RI.4.1",
      objective: "Support an inference with direct textual evidence",
      answerType: "choice",
    },
    {
      id: "art",
      role: "try",
      subject: "art",
      standardCode: "4.NF.A.1",
      objective: "Identify an equivalent fraction to 1/2",
      answerType: "choice",
    },
    {
      id: "math",
      role: "try",
      subject: "math",
      standardCode: "4.OA.A.2",
      objective: "Solve a multiplicative comparison word problem (36 total)",
      answerType: "choice",
    },
    {
      id: "science",
      role: "next",
      subject: "science",
      standardCode: "4-PS3-2",
      objective: "Name the form of energy transferred in the scene",
      answerType: "short_answer",
    },
  ],
};

const SPACE_YOUTUBE_ID = "W_B2UZ_ZoxU";
const SPACE_YOUTUBE_SRC =
  "https://www.youtube-nocookie.com/embed/W_B2UZ_ZoxU?rel=0&modestbranding=1";

const BIOME_SKINS: Record<GradeLevel, Record<BiomeId, BiomeGradeDeckSkin>> = {
  "2": {
    space: {
      lessonTitle: "Station Luna Trail",
      stops: {
        hook: {
          title: "Sunny on Station Luna",
          instr: "Watch the story hook to launch today's mission.",
          dur: 186,
          videoId: SPACE_YOUTUBE_ID,
          videoSrc: SPACE_YOUTUBE_SRC,
          storyFrames: [
            { atSec: 0, caption: "Sunrise hits the solar panels on Station Luna." },
            {
              atSec: 62,
              caption: "One panel cracked — Sunny needs equal parts to balance power.",
            },
            {
              atSec: 124,
              caption: "Complete each stop along the walkway to restore the station.",
            },
          ],
          cta: "Start the lesson",
        },
        ela: {
          title: "Sight Word Signal",
          instr: "Sunny looked out at the blue planet. Which word is a sight word?",
          choices: [
            { id: "a", text: "blue", ok: true },
            { id: "b", text: "planet", ok: false },
            { id: "c", text: "window", ok: false },
          ],
          cta: "Lock in my answer",
        },
        art: {
          title: "Split the Moon",
          instr:
            "Sunny wants to cut a round moon cake into 2 equal halves. How many equal pieces will there be?",
          choices: [
            { id: "a", text: "2 equal pieces", ok: true },
            { id: "b", text: "3 unequal pieces", ok: false },
            { id: "c", text: "5 tiny crumbs", ok: false },
          ],
          cta: "Save my answer",
        },
        math: {
          title: "Make Ten Fuel Cells",
          instr:
            "The rover already holds 6 fuel cells. How many more fuel cells make 10 in total?",
          choices: [
            { id: "a", text: "4 fuel cells", ok: true },
            { id: "b", text: "3 fuel cells", ok: false },
            { id: "c", text: "6 fuel cells", ok: false },
          ],
          cta: "That's 10",
        },
        science: {
          title: "The Floating Riddle",
          instr:
            "I have no rocket and no wings, yet astronauts look right through me to see the stars. What am I?",
          expectedAnswer: "window",
          answerPlaceholder: "Type one word...",
          clues: [
            "You look through me to see the stars.",
            "Every spacecraft cabin has one made of clear glass.",
          ],
          cta: "Complete the trail",
        },
      },
    },
    bugs: {
      lessonTitle: "Clover Meadow Trail",
      stops: {
        hook: {
          title: "Pip Under the Clover Canopy",
          instr: "Watch the story reel to begin Pip's meadow walk.",
          dur: 60,
          storyFrames: [
            {
              atSec: 0,
              caption: "Morning light warms the pebble trail beneath tall green grass.",
            },
            {
              atSec: 20,
              caption: "Pip spots a folded clover leaf and missing morning dewdrops.",
            },
            {
              atSec: 40,
              caption: "Visit each clearing along the trail to help the meadow wake up.",
            },
          ],
          cta: "Start the lesson",
        },
        ela: {
          title: "Sight Word Leaf",
          instr: "Pip spotted a blue beetle on the stem. Which word is a sight word?",
          choices: [
            { id: "a", text: "blue", ok: true },
            { id: "b", text: "beetle", ok: false },
            { id: "c", text: "clover", ok: false },
          ],
          cta: "Lock in my answer",
        },
        art: {
          title: "Split the Leaf",
          instr:
            "Pip folds a wide clover leaf right down the middle into 2 equal halves. How many equal parts are made?",
          choices: [
            { id: "a", text: "2 equal parts", ok: true },
            { id: "b", text: "4 different strips", ok: false },
            { id: "c", text: "1 giant stem", ok: false },
          ],
          cta: "Save my answer",
        },
        math: {
          title: "Make Ten Dewdrops",
          instr:
            "Pip gathered 6 shining dewdrops on a leaf. How many more dewdrops make 10 in total?",
          choices: [
            { id: "a", text: "4 dewdrops", ok: true },
            { id: "b", text: "5 dewdrops", ok: false },
            { id: "c", text: "2 dewdrops", ok: false },
          ],
          cta: "That's 10",
        },
        science: {
          title: "The Dewdrop Riddle",
          instr:
            "I shine like glass on a blade of grass at sunrise, and I vanish when the noon sun warms me. What am I?",
          expectedAnswer: "dew",
          answerPlaceholder: "Type one word...",
          clues: [
            "I am made of tiny drops of morning water.",
            "Grass blades hold me after a cool night.",
          ],
          cta: "Complete the trail",
        },
      },
    },
    sports: {
      lessonTitle: "Field Four Warm-Up",
      stops: {
        hook: {
          title: "Warm-Up on Field Four",
          instr: "Watch the coach's story reel before stepping onto the pitch.",
          dur: 60,
          storyFrames: [
            {
              atSec: 0,
              caption: "Maya sets bright chalk rings down the fresh green stadium turf.",
            },
            {
              atSec: 20,
              caption: "The midfield line needs two equal sides before practice starts.",
            },
            {
              atSec: 40,
              caption: "Dribble through every training station to earn match readiness.",
            },
          ],
          cta: "Start the lesson",
        },
        ela: {
          title: "Sight Word Jersey",
          instr: "Maya passed to the blue jersey on the wing. Which word is a sight word?",
          choices: [
            { id: "a", text: "blue", ok: true },
            { id: "b", text: "jersey", ok: false },
            { id: "c", text: "whistle", ok: false },
          ],
          cta: "Lock in my answer",
        },
        art: {
          title: "Split the Field",
          instr:
            "Coach paints one midfield line to divide the soccer pitch into 2 equal halves. How many equal sides are there?",
          choices: [
            { id: "a", text: "2 equal sides", ok: true },
            { id: "b", text: "3 corner boxes", ok: false },
            { id: "c", text: "6 narrow lanes", ok: false },
          ],
          cta: "Save my answer",
        },
        math: {
          title: "Make Ten Practice Points",
          instr:
            "The team already scored 6 practice points. How many more points make 10 in total?",
          choices: [
            { id: "a", text: "4 points", ok: true },
            { id: "b", text: "2 points", ok: false },
            { id: "c", text: "7 points", ok: false },
          ],
          cta: "That's 10",
        },
        science: {
          title: "The Sideline Riddle",
          instr:
            "I have no voice of my own, yet one quick breath makes the whole field stop and listen. What am I?",
          expectedAnswer: "whistle",
          answerPlaceholder: "Type one word...",
          clues: [
            "A referee wears me on a cord.",
            "Blow air through me to start or pause play.",
          ],
          cta: "Complete the trail",
        },
      },
    },
  },
  "3": {
    space: {
      lessonTitle: "Four Solar Panels on Station Luna",
      stops: {
        hook: {
          title: "Four Equal Solar Panels",
          instr: "Watch the story hook to launch Crew Three's solar mission.",
          dur: 186,
          videoId: SPACE_YOUTUBE_ID,
          videoSrc: SPACE_YOUTUBE_SRC,
          storyFrames: [
            {
              atSec: 0,
              caption: "Crew Three unfolds four wide solar wings along Crater Ridge.",
            },
            {
              atSec: 62,
              caption: "Each wing splits power into four equal fourths for the habitat.",
            },
            {
              atSec: 124,
              caption: "Complete each station down the walkway to charge all 24 cells.",
            },
          ],
          cta: "Start the lesson",
        },
        ela: {
          title: "Lunar Ridge Report",
          passage: [
            "Sunny tilted four wide solar panels toward the morning sun over Crater Ridge.",
            "Because each panel caught direct light, the habitat lights stayed bright all shift.",
          ],
          instr: "Why did the habitat lights stay bright all shift?",
          choices: [
            { id: "a", text: "Each solar panel caught direct sunlight", ok: true },
            { id: "b", text: "A storm cloud passed over the dome", ok: false },
            { id: "c", text: "The rover switched off the walkway lamps", ok: false },
          ],
          cta: "Lock in my answer",
        },
        art: {
          title: "Partition into Fourths",
          instr:
            "A square solar tray is split into 4 equal parts, and 1 part is shaded. What fraction is shaded?",
          choices: [
            { id: "a", text: "1/4 (one fourth)", ok: true },
            { id: "b", text: "1/2 (one half)", ok: false },
            { id: "c", text: "3/4 (three fourths)", ok: false },
          ],
          cta: "Save my answer",
        },
        math: {
          title: "Pack 24 Rover Batteries",
          instr:
            "How many ten-packs and single batteries build exactly 24 rover batteries?",
          choices: [
            { id: "a", text: "2 ten-packs and 4 single batteries", ok: true },
            { id: "b", text: "4 ten-packs and 2 single batteries", ok: false },
            { id: "c", text: "2 ten-packs and 6 single batteries", ok: false },
          ],
          cta: "That's 24",
        },
        science: {
          title: "The Orbit Force Riddle",
          instr:
            "You cannot see my hands, yet I pull moons around planets and keep astronauts' boots near the ground. What force am I?",
          expectedAnswer: "gravity",
          answerPlaceholder: "Type one word...",
          clues: [
            "I pull objects toward larger masses like Earth and the Moon.",
            "My name starts with the letter G.",
          ],
          cta: "Complete the trail",
        },
      },
    },
    bugs: {
      lessonTitle: "Four Clover Leaves on the Trail",
      stops: {
        hook: {
          title: "Four Clover Leaves",
          instr: "Watch the meadow story reel to begin today's four-leaf survey.",
          dur: 60,
          storyFrames: [
            {
              atSec: 0,
              caption: "Pip maps four broad clover stems arching over the pebble trail.",
            },
            {
              atSec: 20,
              caption: "Cool morning mist gathers in one fourth of every blossom.",
            },
            {
              atSec: 40,
              caption: "Finish each meadow station to bundle 24 seeds before noon.",
            },
          ],
          cta: "Start the lesson",
        },
        ela: {
          title: "Clover Trail Report",
          passage: [
            "Pip counted four tall clover stems shading the pebble trail before sunrise.",
            "Because each leaf caught cool mist, the beetles had four equal water bowls.",
          ],
          instr: "Why did the beetles have water on the trail?",
          choices: [
            { id: "a", text: "Each clover leaf caught cool morning mist", ok: true },
            { id: "b", text: "A garden hose sprayed the rocks at noon", ok: false },
            { id: "c", text: "The beetles carried buckets from the pond", ok: false },
          ],
          cta: "Lock in my answer",
        },
        art: {
          title: "Four Equal Petals",
          instr:
            "A wildflower blossom has 4 equal petals, and 1 petal has a bright dewdrop. What fraction holds the dewdrop?",
          choices: [
            { id: "a", text: "1/4 (one fourth)", ok: true },
            { id: "b", text: "1/3 (one third)", ok: false },
            { id: "c", text: "2/4 (two fourths)", ok: false },
          ],
          cta: "Save my answer",
        },
        math: {
          title: "Gather 24 Clover Seeds",
          instr:
            "Ants store seeds in bundles of 10 and loose singles. Which set makes exactly 24 clover seeds?",
          choices: [
            { id: "a", text: "2 bundles of ten and 4 single seeds", ok: true },
            { id: "b", text: "3 bundles of ten and 4 single seeds", ok: false },
            { id: "c", text: "4 bundles of ten and 2 single seeds", ok: false },
          ],
          cta: "That's 24",
        },
        science: {
          title: "The Yellow Dust Riddle",
          instr:
            "Bees carry my golden dust from blossom to blossom so new seeds can grow in the meadow. What am I?",
          expectedAnswer: "pollen",
          answerPlaceholder: "Type one word...",
          clues: [
            "Flowers make this powdery yellow dust.",
            "Bees help move it from one flower to another.",
          ],
          cta: "Complete the trail",
        },
      },
    },
    sports: {
      lessonTitle: "Four Quarters on Field Four",
      stops: {
        hook: {
          title: "Four-Quarter Match",
          instr: "Watch the game-plan story reel before starting the four-quarter drill.",
          dur: 60,
          storyFrames: [
            {
              atSec: 0,
              caption: "Coach splits Saturday's match into four equal quarters on Field Four.",
            },
            {
              atSec: 20,
              caption: "One fourth of the practice grid is marked for quick passing drills.",
            },
            {
              atSec: 40,
              caption: "Complete every stop along the lane to pack 24 bottles and finish strong.",
            },
          ],
          cta: "Start the lesson",
        },
        ela: {
          title: "Sideline Strategy Note",
          passage: [
            "Maya kept short passes crisp along the wet grass during the second quarter.",
            "Because the ball stayed low on the turf, teammates trapped every pass cleanly.",
          ],
          instr: "Why did teammates trap every pass cleanly?",
          choices: [
            { id: "a", text: "The ball stayed low on the turf", ok: true },
            { id: "b", text: "The stadium lights turned off early", ok: false },
            { id: "c", text: "The referee moved the sideline cones", ok: false },
          ],
          cta: "Lock in my answer",
        },
        art: {
          title: "Four Court Zones",
          instr:
            "A training grid is divided into 4 equal boxes, and 1 box is marked for dribbling. What fraction is marked?",
          choices: [
            { id: "a", text: "1/4 (one fourth)", ok: true },
            { id: "b", text: "1/2 (one half)", ok: false },
            { id: "c", text: "4/4 (four fourths)", ok: false },
          ],
          cta: "Save my answer",
        },
        math: {
          title: "Pack 24 Team Bottles",
          instr:
            "Water crates hold 10 bottles each. Which combination packs exactly 24 team water bottles?",
          choices: [
            { id: "a", text: "2 full crates and 4 extra bottles", ok: true },
            { id: "b", text: "2 full crates and 8 extra bottles", ok: false },
            { id: "c", text: "4 full crates and 2 extra bottles", ok: false },
          ],
          cta: "That's 24",
        },
        science: {
          title: "The Turf Force Riddle",
          instr:
            "When a soccer ball rolls across thick grass, I rub against it and slowly bring the ball to a stop. What force am I?",
          expectedAnswer: "friction",
          answerPlaceholder: "Type one word...",
          clues: [
            "I act whenever two surfaces rub together.",
            "Cleats use me so players do not slip on grass.",
          ],
          cta: "Complete the trail",
        },
      },
    },
  },
  "4": {
    space: {
      lessonTitle: "Lunar Relay Engineering",
      stops: {
        hook: {
          title: "Relay Dish Alignment",
          instr: "Watch the engineering briefing to launch the lunar relay trail.",
          dur: 186,
          videoId: SPACE_YOUTUBE_ID,
          videoSrc: SPACE_YOUTUBE_SRC,
          storyFrames: [
            {
              atSec: 0,
              caption: "Station Luna aligns three beacon dishes around the crater rim.",
            },
            {
              atSec: 62,
              caption: "Silver dust slows charging until the crew balances the 8-panel shield.",
            },
            {
              atSec: 124,
              caption: "Clear every relay stop to lock in 36 canisters and full solar power.",
            },
          ],
          cta: "Start the lesson",
        },
        ela: {
          title: "Crater Log Evidence",
          passage: [
            "Commander Lin noticed fine silver dust coating the western solar array after the rover passed.",
            "She scheduled a quick brush sweep so the cells would keep charging at full speed.",
          ],
          instr: "Which detail best explains why Lin scheduled a brush sweep?",
          choices: [
            { id: "a", text: "Fine silver dust coated the solar array", ok: true },
            { id: "b", text: "The western walkway lamps were too bright", ok: false },
            { id: "c", text: "The rover needed bigger tires", ok: false },
          ],
          cta: "Lock in my answer",
        },
        art: {
          title: "Equivalent Shield Panels",
          instr:
            "Half (1/2) of an 8-panel orbital shield is active. Which fraction is equivalent to 1/2?",
          choices: [
            { id: "a", text: "4/8", ok: true },
            { id: "b", text: "3/8", ok: false },
            { id: "c", text: "5/8", ok: false },
          ],
          cta: "Save my answer",
        },
        math: {
          title: "Orbital Supply Count",
          instr:
            "One storage bay holds 9 oxygen canisters. The main deck holds 4 times as many canisters. How many are on the main deck?",
          choices: [
            { id: "a", text: "36 canisters", ok: true },
            { id: "b", text: "13 canisters", ok: false },
            { id: "c", text: "27 canisters", ok: false },
          ],
          cta: "Lock in 36",
        },
        science: {
          title: "Solar Panel Energy",
          instr:
            "Solar panels on Station Luna capture beams from the sun and convert them into electricity. What form of energy arrives from the sun?",
          expectedAnswer: "light",
          answerPlaceholder: "Type one word...",
          clues: [
            "Photovoltaic panels need bright beams of this to charge.",
            "It lets you see across a room when you flip a lamp on.",
          ],
          cta: "Complete the trail",
        },
      },
    },
    bugs: {
      lessonTitle: "Meadow Ecosystem Survey",
      stops: {
        hook: {
          title: "Canopy Micro-Climate",
          instr: "Watch the meadow field reel before beginning the ecosystem survey.",
          dur: 60,
          storyFrames: [
            {
              atSec: 0,
              caption: "Tall grass blades form a shaded roof that keeps soil cool and damp.",
            },
            {
              atSec: 20,
              caption: "Ladybugs patrol the clover canopy while sunlight feeds green leaves.",
            },
            {
              atSec: 40,
              caption: "Walk every clearing to log fractions, dewdrop totals, and plant energy.",
            },
          ],
          cta: "Start the lesson",
        },
        ela: {
          title: "Ladybug Patrol Notes",
          passage: [
            "A spotted ladybug climbed the tallest clover stem whenever tiny aphids gathered on the buds.",
            "Within an hour, the young leaves stayed green and undamaged.",
          ],
          instr: "Which evidence shows the ladybug helped the clover plant?",
          choices: [
            { id: "a", text: "The young leaves stayed green and undamaged", ok: true },
            { id: "b", text: "The stem grew three feet taller in one minute", ok: false },
            { id: "c", text: "All the morning dew froze into ice", ok: false },
          ],
          cta: "Lock in my answer",
        },
        art: {
          title: "Equivalent Leaf Sections",
          instr:
            "A meadow map splits a clearing into 8 equal plots, and 1/2 of the plots hold clover. Which fraction equals 1/2?",
          choices: [
            { id: "a", text: "4/8", ok: true },
            { id: "b", text: "2/8", ok: false },
            { id: "c", text: "6/8", ok: false },
          ],
          cta: "Save my answer",
        },
        math: {
          title: "Meadow Dewdrop Count",
          instr:
            "One small fern holds 9 dewdrops. A giant clover arch holds 4 times as many dewdrops. How many dewdrops are on the clover arch?",
          choices: [
            { id: "a", text: "36 dewdrops", ok: true },
            { id: "b", text: "13 dewdrops", ok: false },
            { id: "c", text: "32 dewdrops", ok: false },
          ],
          cta: "Lock in 36",
        },
        science: {
          title: "Leaf Food Energy",
          instr:
            "Green grass blades absorb beams from the morning sun to make their own food. What form of energy powers photosynthesis?",
          expectedAnswer: "light",
          answerPlaceholder: "Type one word...",
          clues: [
            "Plants cannot grow in a pitch-dark cupboard without it.",
            "The sun shines it down onto every leaf.",
          ],
          cta: "Complete the trail",
        },
      },
    },
    sports: {
      lessonTitle: "Championship Playbook Lab",
      stops: {
        hook: {
          title: "Pace and Spacing",
          instr: "Watch the playbook story reel before running the spacing lab.",
          dur: 60,
          storyFrames: [
            {
              atSec: 0,
              caption: "Before kickoff, the squad maps clean spacing lanes across the turf.",
            },
            {
              atSec: 20,
              caption: "Half of the 8-square grid opens up for crisp two-touch passing.",
            },
            {
              atSec: 40,
              caption: "Clear every station down the pitch to set 36 cones and light the field.",
            },
          ],
          cta: "Start the lesson",
        },
        ela: {
          title: "Halftime Hydration Log",
          passage: [
            "Sprinters who drank water at every quarter break kept their lap times steady in the afternoon sun.",
            "Players who skipped water slowed down during the final five minutes.",
          ],
          instr: "Which detail supports the value of quarter water breaks?",
          choices: [
            { id: "a", text: "Players who drank water kept steady lap times", ok: true },
            { id: "b", text: "The stadium flag waved faster at noon", ok: false },
            { id: "c", text: "The scoreboard changed from green to gold", ok: false },
          ],
          cta: "Lock in my answer",
        },
        art: {
          title: "Equivalent Turf Grid",
          instr:
            "A field chart has 8 equal training squares, and 1/2 of the field is reserved for passing drills. Which fraction equals 1/2?",
          choices: [
            { id: "a", text: "4/8", ok: true },
            { id: "b", text: "3/8", ok: false },
            { id: "c", text: "7/8", ok: false },
          ],
          cta: "Save my answer",
        },
        math: {
          title: "Drill Cone Setup",
          instr:
            "One agility lane uses 9 cones. The full field uses 4 times as many cones. How many cones are set out in total?",
          choices: [
            { id: "a", text: "36 cones", ok: true },
            { id: "b", text: "13 cones", ok: false },
            { id: "c", text: "45 cones", ok: false },
          ],
          cta: "Lock in 36",
        },
        science: {
          title: "Stadium Floodlight Energy",
          instr:
            "Tall stadium towers convert electrical energy into bright beams that illuminate the entire field at dusk. What form of energy shines down onto the turf?",
          expectedAnswer: "light",
          answerPlaceholder: "Type one word...",
          clues: [
            "Stadium towers turn electricity into this so players can see the ball.",
            "It rhymes with 'bright'.",
          ],
          cta: "Complete the trail",
        },
      },
    },
  },
};

/**
 * Pure curriculum composer: binds a grade's locked Academic Core
 * onto any Interest Biome skin, producing ready-to-render WorldBlock items.
 */
export function composeLessonDeck(
  grade: GradeLevel,
  biome: BiomeId,
): { lessonTitle: string; blocks: WorldBlock[] } {
  const cores = GRADE_CORES[grade];
  const skin = BIOME_SKINS[grade][biome];

  const blocks: WorldBlock[] = cores.map((core) => {
    const stopSkin = skin.stops[core.id];
    const isVideoHook = core.id === "hook";
    return {
      id: core.id,
      role: core.role,
      kind: isVideoHook ? "video.story" : "text.question",
      subject: core.subject,
      standardCode: core.standardCode,
      objective: core.objective,
      title: stopSkin.title,
      dur: stopSkin.dur,
      videoId: stopSkin.videoId,
      videoSrc: stopSkin.videoSrc,
      storyFrames: stopSkin.storyFrames,
      passage: stopSkin.passage,
      instr: stopSkin.instr,
      choices: stopSkin.choices,
      expectedAnswer: stopSkin.expectedAnswer,
      answerPlaceholder: stopSkin.answerPlaceholder,
      clues: stopSkin.clues,
      cta: stopSkin.cta,
    };
  });

  return {
    lessonTitle: skin.lessonTitle,
    blocks,
  };
}
