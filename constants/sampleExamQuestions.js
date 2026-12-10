// FWF SAMPLE QUESTIONS, for testing the Exam Simulator only.
// Written by FWF. They are NOT official past-paper questions and are labelled
// "FWF sample" everywhere they appear. Admins load them from Admin > Exam Questions
// and can unpublish or delete them once real questions are in the bank.

const S = "FWF sample question (for testing; not from an official paper)";
const q = (subject, topic, difficulty, statement, options, correct, explanation) => ({
  subject, topic, difficulty, statement, options, correct, explanation,
  exams: ["ALL"], source: S, sourceType: "sample", status: "published",
});

export const SAMPLE_QUESTIONS = [
  // ── Mathematics ──
  q("math", "Differentiation", "easy", "If $f(x) = x^3$, then $f'(2)$ equals", ["6", "8", "12", "3"], "C", "$f'(x) = 3x^2$, so $f'(2) = 3 \\times 4 = 12$."),
  q("math", "Differentiation", "medium", "The derivative of $\\sin x \\cos x$ with respect to $x$ is", ["$\\cos 2x$", "$\\sin 2x$", "$-\\sin 2x$", "$\\cos^2 x$"], "A", "$\\sin x \\cos x = \\tfrac12 \\sin 2x$, whose derivative is $\\cos 2x$."),
  q("math", "Integration", "easy", "$\\displaystyle\\int_0^1 2x\\,dx$ equals", ["0", "1", "2", "1/2"], "B", "$[x^2]_0^1 = 1$."),
  q("math", "Integration", "medium", "$\\displaystyle\\int \\frac{1}{x}\\,dx$ equals", ["$x^{-2} + C$", "$\\ln|x| + C$", "$e^x + C$", "$-\\frac{1}{x^2} + C$"], "B", "The antiderivative of $1/x$ is $\\ln|x|$."),
  q("math", "Quadratic Equations", "easy", "The roots of $x^2 - 5x + 6 = 0$ are", ["1 and 6", "2 and 3", "-2 and -3", "-1 and 6"], "B", "$(x-2)(x-3) = 0$."),
  q("math", "Quadratic Equations", "medium", "For $x^2 + kx + 9 = 0$ to have equal roots, $k$ must be", ["$\\pm 3$", "$\\pm 6$", "$\\pm 9$", "0"], "B", "Discriminant $k^2 - 36 = 0$, so $k = \\pm 6$."),
  q("math", "Trigonometry", "easy", "$\\sin^2\\theta + \\cos^2\\theta$ equals", ["0", "1", "2", "$\\tan\\theta$"], "B", "This is the Pythagorean identity."),
  q("math", "Trigonometry", "medium", "The value of $\\tan 45^\\circ + \\cos 60^\\circ$ is", ["1", "1.5", "2", "0.5"], "B", "$1 + 0.5 = 1.5$."),
  q("math", "Matrices", "medium", "The determinant of $\\begin{pmatrix} 2 & 3 \\\\ 1 & 4 \\end{pmatrix}$ is", ["5", "11", "8", "-5"], "A", "$2\\cdot4 - 3\\cdot1 = 5$."),

  // ── Basic Mathematics ──
  q("basic-math", "Percentages", "easy", "What is 15% of 240?", ["24", "36", "32", "40"], "B", "$0.15 \\times 240 = 36$."),
  q("basic-math", "Percentages", "medium", "A price rises from Rs. 800 to Rs. 1000. The percentage increase is", ["20%", "25%", "15%", "30%"], "B", "Increase 200 on 800 is 25%."),
  q("basic-math", "Ratios", "easy", "Divide 60 in the ratio 2 : 3. The larger part is", ["24", "30", "36", "40"], "C", "$60 \\times 3/5 = 36$."),
  q("basic-math", "Ratios", "medium", "If $a : b = 3 : 4$ and $b : c = 2 : 5$, then $a : c$ is", ["3 : 10", "6 : 20", "3 : 5", "Both A and B"], "D", "$a:b:c = 6:8:20$, so $a:c = 6:20 = 3:10$."),
  q("basic-math", "Arithmetic", "easy", "$\\frac{3}{4} + \\frac{1}{8}$ equals", ["$\\frac{7}{8}$", "$\\frac{4}{12}$", "$\\frac{1}{2}$", "1"], "A", "$\\frac{6}{8} + \\frac{1}{8} = \\frac{7}{8}$."),

  // ── Physics ──
  q("physics", "Kinematics", "easy", "A car starts from rest and accelerates at $2\\,\\text{m/s}^2$ for 5 s. Its final speed is", ["5 m/s", "10 m/s", "20 m/s", "2.5 m/s"], "B", "$v = at = 2 \\times 5 = 10$ m/s."),
  q("physics", "Kinematics", "medium", "A ball is dropped from rest. Taking $g = 10\\,\\text{m/s}^2$, the distance it falls in 3 s is", ["30 m", "45 m", "90 m", "15 m"], "B", "$s = \\tfrac12 g t^2 = 5 \\times 9 = 45$ m."),
  q("physics", "Work and Energy", "easy", "The SI unit of work is the", ["watt", "newton", "joule", "pascal"], "C", "Work is measured in joules."),
  q("physics", "Work and Energy", "medium", "A 2 kg body moves at 3 m/s. Its kinetic energy is", ["6 J", "9 J", "18 J", "3 J"], "B", "$\\tfrac12 m v^2 = \\tfrac12 \\cdot 2 \\cdot 9 = 9$ J."),
  q("physics", "Electricity", "easy", "A 6 V battery drives a current through a 3 Ω resistor. The current is", ["2 A", "18 A", "0.5 A", "3 A"], "A", "$I = V/R = 6/3 = 2$ A."),
  q("physics", "Electricity", "medium", "Two 4 Ω resistors connected in parallel have an equivalent resistance of", ["8 Ω", "4 Ω", "2 Ω", "1 Ω"], "C", "$R = \\frac{4 \\times 4}{4 + 4} = 2$ Ω."),
  q("physics", "Waves", "medium", "A wave has frequency 50 Hz and wavelength 2 m. Its speed is", ["25 m/s", "100 m/s", "52 m/s", "48 m/s"], "B", "$v = f\\lambda = 100$ m/s."),

  // ── Chemistry ──
  q("chemistry", "Atomic Structure", "easy", "The number of protons in an atom is its", ["mass number", "atomic number", "neutron number", "valency"], "B", "Atomic number = number of protons."),
  q("chemistry", "Atomic Structure", "medium", "How many neutrons are in $^{23}_{11}\\text{Na}$?", ["11", "12", "23", "34"], "B", "$23 - 11 = 12$."),
  q("chemistry", "Stoichiometry", "easy", "The molar mass of $\\text{H}_2\\text{O}$ (H = 1, O = 16) is", ["17 g/mol", "18 g/mol", "16 g/mol", "20 g/mol"], "B", "$2 + 16 = 18$."),
  q("chemistry", "Stoichiometry", "medium", "How many moles are in 44 g of $\\text{CO}_2$ (C = 12, O = 16)?", ["0.5", "1", "2", "44"], "B", "Molar mass is 44 g/mol, so 1 mole."),
  q("chemistry", "Chemical Bonding", "easy", "The bond in a chlorine molecule $\\text{Cl}_2$ is", ["ionic", "non-polar covalent", "metallic", "hydrogen bond"], "B", "Two identical atoms share electrons equally."),
  q("chemistry", "Chemical Bonding", "medium", "Which molecule is linear?", ["$\\text{H}_2\\text{O}$", "$\\text{NH}_3$", "$\\text{CO}_2$", "$\\text{CH}_4$"], "C", "$\\text{CO}_2$ has two bonding domains and no lone pairs on carbon."),

  // ── Biology ──
  q("biology", "Cell Biology", "easy", "The organelle that carries out aerobic respiration is the", ["ribosome", "mitochondrion", "Golgi apparatus", "lysosome"], "B", "Mitochondria are the site of aerobic respiration."),
  q("biology", "Cell Biology", "medium", "Which structure is found in plant cells but not in animal cells?", ["cell membrane", "ribosome", "cell wall", "mitochondrion"], "C", "Plant cells have a cellulose cell wall."),
  q("biology", "Genetics", "easy", "DNA is made of units called", ["amino acids", "nucleotides", "fatty acids", "monosaccharides"], "B", "Nucleotides are the monomers of DNA."),
  q("biology", "Genetics", "medium", "In a cross $Aa \\times Aa$, the fraction of offspring expected to be $aa$ is", ["1/2", "1/4", "3/4", "0"], "B", "The Punnett square gives 1 AA : 2 Aa : 1 aa."),
  q("biology", "Human Physiology", "easy", "Red blood cells carry oxygen bound to", ["insulin", "haemoglobin", "keratin", "myosin"], "B", "Haemoglobin binds oxygen."),
  q("biology", "Human Physiology", "medium", "The valve between the left atrium and left ventricle is the", ["tricuspid valve", "bicuspid (mitral) valve", "pulmonary valve", "aortic valve"], "B", "The mitral (bicuspid) valve guards the left atrioventricular opening."),
  q("biology", "Enzymes", "medium", "Enzymes speed up reactions by", ["raising temperature", "lowering activation energy", "increasing products", "changing equilibrium"], "B", "Enzymes lower the activation energy."),

  // ── English ──
  q("english", "Synonyms", "easy", "Choose the word closest in meaning to ABUNDANT.", ["scarce", "plentiful", "tiny", "hidden"], "B", "Abundant means plentiful."),
  q("english", "Synonyms", "medium", "Choose the word closest in meaning to METICULOUS.", ["careless", "careful", "quick", "angry"], "B", "Meticulous means showing great attention to detail."),
  q("english", "Antonyms", "easy", "Choose the word most opposite in meaning to ANCIENT.", ["old", "modern", "historic", "aged"], "B", "Modern is the opposite of ancient."),
  q("english", "Antonyms", "medium", "Choose the word most opposite in meaning to CANDID.", ["frank", "honest", "secretive", "open"], "C", "Candid means open and honest; secretive is the opposite."),
  q("english", "Sentence Completion", "easy", "She has been living here ____ 2019.", ["for", "since", "from", "at"], "B", "Use \"since\" with a point in time."),
  q("english", "Sentence Completion", "medium", "Neither the teacher nor the students ____ aware of the change.", ["was", "were", "is", "has been"], "B", "With neither...nor, the verb agrees with the nearer subject, \"students\"."),
  q("english", "Analogy", "medium", "BOOK : AUTHOR :: PAINTING : ____", ["canvas", "artist", "gallery", "colour"], "B", "An author creates a book; an artist creates a painting."),

  // ── Computer Science ──
  q("computer", "Number Systems", "easy", "The binary number 1010 equals which decimal number?", ["8", "10", "12", "5"], "B", "$8 + 2 = 10$."),
  q("computer", "Number Systems", "medium", "The hexadecimal number 1F equals which decimal number?", ["15", "31", "16", "25"], "B", "$16 + 15 = 31$."),
  q("computer", "Hardware", "easy", "Which of these is volatile memory?", ["ROM", "RAM", "Hard disk", "Flash drive"], "B", "RAM loses its contents when power is off."),
  q("computer", "Programming", "medium", "In most programming languages, the result of 7 % 3 (remainder) is", ["2", "1", "0", "3"], "B", "7 = 2 × 3 + 1."),
  q("computer", "Programming", "easy", "Which structure repeats a block of code?", ["if statement", "loop", "variable", "comment"], "B", "Loops repeat code."),

  // ── Statistics ──
  q("statistics", "Measures of Central Tendency", "easy", "The mean of 2, 4, 6, 8 is", ["4", "5", "6", "20"], "B", "$20 / 4 = 5$."),
  q("statistics", "Measures of Central Tendency", "medium", "The median of 7, 1, 9, 3, 5 is", ["3", "5", "7", "9"], "B", "Sorted: 1, 3, 5, 7, 9; the middle value is 5."),
  q("statistics", "Probability", "easy", "A fair coin is tossed once. The probability of heads is", ["0", "1/4", "1/2", "1"], "C", "Two equally likely outcomes."),
  q("statistics", "Probability", "medium", "Two fair dice are rolled. The probability that the sum is 7 is", ["1/6", "1/12", "1/36", "7/36"], "A", "6 of the 36 outcomes sum to 7."),

  // ── Analytical reasoning / IQ ──
  q("analytical", "Number Series", "easy", "Find the next number: 2, 4, 8, 16, ...", ["18", "24", "32", "30"], "C", "Each term doubles."),
  q("analytical", "Number Series", "medium", "Find the next number: 1, 4, 9, 16, 25, ...", ["30", "36", "35", "49"], "B", "These are square numbers; next is $6^2 = 36$."),
  q("analytical", "Logical Deduction", "medium", "All roses are flowers. Some flowers fade quickly. Which statement must be true?", ["All roses fade quickly", "Some roses fade quickly", "No rose fades quickly", "None of these must be true"], "D", "The facts do not say which flowers fade quickly."),
  q("analytical", "Logical Deduction", "easy", "Ali is taller than Bilal. Bilal is taller than Saad. Who is shortest?", ["Ali", "Bilal", "Saad", "Cannot be decided"], "C", "Ali > Bilal > Saad."),
  q("analytical", "Coding-Decoding", "medium", "If CAT is coded as DBU, how is DOG coded?", ["EPH", "CNF", "EOH", "DPH"], "A", "Each letter moves one place forward."),

  // ── Quantitative reasoning ──
  q("quantitative", "Arithmetic", "easy", "A shop sells 3 pens for Rs. 45. What do 7 pens cost?", ["Rs. 90", "Rs. 105", "Rs. 115", "Rs. 120"], "B", "One pen costs 15; $7 \\times 15 = 105$."),
  q("quantitative", "Arithmetic", "medium", "A train travels 180 km in 2.5 hours. Its average speed is", ["60 km/h", "72 km/h", "75 km/h", "90 km/h"], "B", "$180 / 2.5 = 72$."),
  q("quantitative", "Algebra", "easy", "If $3x + 5 = 20$, then $x$ is", ["3", "5", "15", "25/3"], "B", "$3x = 15$."),
  q("quantitative", "Algebra", "medium", "If $x + y = 10$ and $x - y = 4$, then $xy$ is", ["21", "24", "16", "20"], "A", "$x = 7$, $y = 3$."),
  q("quantitative", "Geometry", "medium", "The area of a circle of radius 7 cm (take $\\pi = 22/7$) is", ["44 cm²", "154 cm²", "49 cm²", "308 cm²"], "B", "$\\frac{22}{7} \\times 49 = 154$."),

  // ── Logical reasoning (MDCAT) ──
  q("logical-reasoning", "Critical Thinking", "medium", "\"Every student who studied passed. Hina passed.\" What follows?", ["Hina studied", "Hina did not study", "Hina may or may not have studied", "No student failed"], "C", "Passing does not prove studying; the statement only covers students who studied."),
  q("logical-reasoning", "Critical Thinking", "easy", "If today is Monday, what day will it be 10 days from now?", ["Wednesday", "Thursday", "Friday", "Tuesday"], "B", "10 days = 1 week + 3 days; Monday + 3 = Thursday."),
  q("logical-reasoning", "Pattern Recognition", "medium", "Which word does not belong: Apple, Mango, Carrot, Banana?", ["Apple", "Mango", "Carrot", "Banana"], "C", "Carrot is a vegetable; the others are fruits."),
  q("logical-reasoning", "Pattern Recognition", "easy", "Find the missing letter: A, C, E, G, ?", ["H", "I", "J", "K"], "B", "Every second letter."),
];
