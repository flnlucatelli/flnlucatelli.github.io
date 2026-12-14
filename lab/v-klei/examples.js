// Each example is a complete target program. Its observations are evaluated by the worker.
export const examples = [
  {
    id: "square",
    title: "A scalar map",
    file: "square.tgt",
    note: "Change the point or the linear argument in the last line to see how each contributes.",
    source: `-- The second clause is the chosen reverse action for squaring.
type Line = (Q, Q, id);

arrow sq(x : Line) : Line =
  x*x | w => 2*x*w;

eval sq(3);
sq(3; 2);`
  },
  {
    id: "walk",
    title: "A walk on the integers",
    file: "walk.tgt",
    note: "The count and the position are discrete. I have chosen a rational space at the position. What happens to the 7?",
    source: `type Count = (Nat, Zero, id);
type Site = (Int, Q, id);

arrow step(p : Count * Site) : Count * Site =
  (fst(p)+1, snd(p)-1) | w => (zero, snd(w));

step((4,0); ((),7));`
  },
  {
    id: "coproduct",
    title: "A coproduct",
    file: "coproduct.tgt",
    note: "The tag selects which coordinates of the ambient linear space survive.",
    source: `type A = (Q, Q, id);
type B = (Unit, Q[2], id);

arrow keep : A + B -> A + B = identity[A + B];

keep(left(3); (1,(4,5)));
keep(right(()); (1,(4,5)));`
  },
  {
    id: "projector",
    title: "Splitting a projector",
    file: "projector.tgt",
    note: "The identity of Image acts by the projector on its ambient coordinates.",
    source: `type Host = (Unit, Q[2], id);
arrow p(x : Host) : Host =
  x | w => (fst(w) + snd(w), zero);

type Image = split p;
arrow i : Image -> Image = identity[Image];

i((); (4,5));`
  },
  {
    id: "calls",
    title: "A function as a result",
    file: "calls.tgt",
    note: "Each weighted call contributes to the linear action on the captured argument.",
    source: `type Line = (Q, Q, id);
arrow mul(p : Line * Line) : Line =
  fst(p)*snd(p) | w => (snd(p)*w, fst(p)*w);
arrow scale : Line -> (Line -> Line) = curry(mul);

eval scale(7)(3);
scale(7; calls [2 => 3, 5 => -1]);`
  },
  {
    id: "loss",
    title: "Mean squared error",
    file: "loss.tgt",
    note: "At the origin the linear action sends weight one to the two components of the gradient.",
    source: `type Weights = (Q[2], Q[2], id);
type Score = (Q, Q, id);

arrow loss(x : Weights) : Score =
  mse(x,(2,4)) | w => vscale(w, vsub(x,(2,4)));

loss((0,0); 1);
eval loss((1,2));`
  },
  {
    id: "mix",
    title: "Two channels",
    file: "mix.tgt",
    note: "The second coordinate counts twice. Changing its coefficient leaves the point computation alone.",
    source: `type Line = (Q, Q, id);
type Probe = (Q, Q[2], id);

arrow mix(x : Line) : Probe =
  x + 1 | w => fst(w) + 2*snd(w);

typeof mix;
eval mix(3);
mix(3; (4,5));`
  },
  {
    id: "gate",
    title: "A Boolean gate",
    file: "gate.tgt",
    note: "At false every incoming vector is sent to zero. At true the identity leaves it alone.",
    source: `type Gate = (Bool, Q,
  b => b | w => if b then w else zero);

arrow gateId : Gate -> Gate = identity[Gate];
gateId(false; 7);
gateId(true; 7);`
  },
  {
    id: "compose",
    title: "Composition",
    file: "compose.tgt",
    note: "Read the point computation from right to left in f . g . h. The vector passes through f first.",
    source: `type Line = (Q, Q, id);
arrow h(x : Line) : Line = x+1 | w => w;
arrow g(x : Line) : Line = 2*x | w => 2*w;
arrow f(x : Line) : Line = x*x | w => 2*x*w;

arrow k : Line -> Line = f . g . h;
typeof k;
eval k(2);
k(2; 1);`
  },
  {
    id: "flag",
    title: "A moving point",
    file: "flag.tgt",
    note: "At false, the point moves to true. A second application sees the linear action at true.",
    source: `type Flag = (Bool, Q,
  b => true | w => if b then w else 2*w);

arrow i : Flag -> Flag = identity[Flag];
i(false; 3);
i(true; 3);
(i . i)(false; 3);`
  },
  {
    id: "split",
    title: "The two composites of a splitting",
    file: "split.tgt",
    note: "The two composites have different types. Both use the same ambient coordinates for the answer.",
    source: `type Host = (Bool, Q[2], id);
arrow p(b : Host) : Host =
  true | w => (fst(w) + snd(w), zero);
type Image = split p;

arrow inc : Image -> Host = embedMap[Image];
arrow ret : Host -> Image = projectMap[Image];

eval embed(project[Image](false));
(inc . ret)(false; (4,5));
(ret . inc)(project[Image](false); (4,5));`
  },
  {
    id: "assume",
    title: "An idempotent over Q",
    file: "assume.tgt",
    note: "Applying (u,v) ↦ (u+v,0) twice gives (u+v+0,0). This calculation works at every rational point.",
    source: `type T = (Q, Q[2],
  assume x => x | w => (fst(w) + snd(w), zero));

arrow i : T -> T = identity[T];
i(8; (3,4));`
  },
  {
    id: "assume-split",
    title: "Splitting over Q",
    file: "assume-split.tgt",
    note: "The proof is the same as for the triple. Here p is already an arrow, so I can name its image with split.",
    source: `type Host = (Q, Q[2], id);
arrow p(x : Host) : Host =
  x | w => (fst(w) + snd(w), zero);
type T = assume split p;

arrow i : T -> T = identity[T];
i(8; (3,4));`
  }
];
