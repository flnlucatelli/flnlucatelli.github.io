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
    title: "An arrow between two triples",
    file: "mix.tgt",
    note: "The point increases by one. The second coordinate of an incoming weight counts twice.",
    source: `type Line = (Q, Q, id);
type Probe = (Q, Q[2], id);

arrow mix(x : Line) : Probe =
  x + 1 | w => fst(w) + 2*snd(w);

eval mix(3);
mix(3; (4,5));`
  }
];
