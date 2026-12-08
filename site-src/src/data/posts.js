export const posts = [
{
 slug: 'superposition-and-sae', type: 'Foundations', num: '01', time: '4 min read', date: '2026-12-08',
 title: 'Why use a sparse autoencoder?',
 subtitle: 'Superposition offers one explanation for why neurons and concepts need not line up one to one.',
 takeaway: 'An SAE gives us candidate features to investigate. A feature can have a convincing name without being responsible for the model’s decision.',
 tags: ['SAE', 'Superposition', 'Mechanistic interpretability'],
 sections: [
 ['The question', 'A hidden layer might have only a few hundred dimensions, yet respond to many more patterns. It is tempting to assign one concept to each neuron, but the architecture does not require the network to organize itself that way.'],
 ['What superposition means', 'A model can represent features along directions that are not orthogonal. A single coordinate can then respond to more than one feature. When features are sparse and seldom occur together, the model can sometimes tolerate the interference. Imagine encoding three signals along three directions in a plane: two coordinates are enough to express all three directions, although combinations can be harder to disentangle. This is a toy illustration, not evidence that every neuron with several apparent roles uses superposition.'],
 ['What an SAE separates', 'A sparse autoencoder maps a hidden vector into a wider set of latent features, activates only a small subset for a given input, and uses their decoder directions to reconstruct the original vector. The strongest activations suggest what a latent might represent. Held-out examples can test the label, and a controlled intervention can test whether the latent affects the output. These tests answer different questions.'],
 ['What this means for recommendation', 'Suppose a feature appears to track interest in science fiction. Its strongest examples might simply contain popular items from that category. A more informative test controls for candidate availability and popularity, then compares the effect of editing the feature with no edit and with a random direction of the same magnitude. Low reconstruction error alone tells us little about whether the model relies on that feature.']
 ],
 refs: [['Toy Models of Superposition', 'https://transformer-circuits.pub/2022/toy_model/index.html']]
},
{
 slug: 'topk-and-batchtopk', type: 'Foundations', num: '02', time: '4 min read', date: '2026-12-08',
 title: 'TopK vs. BatchTopK',
 subtitle: 'Should the sparsity budget belong to each example or to the batch as a whole?',
 takeaway: 'BatchTopK lets examples use different numbers of features. When comparing methods, measure how many features actually fire at inference.',
 tags: ['SAE', 'Sparsity', 'BatchTopK'],
 sections: [
 ['A fixed budget is a design choice', 'Giving every example the same number of active features makes sparsity easy to control. It also rules out the possibility that a simple representation needs fewer features while a more varied one needs more. TopK and BatchTopK make different choices about where to impose the constraint.'],
 ['How the two methods allocate features', 'TopK retains the K largest candidate activations for each example. BatchTopK pools the candidates from B examples and retains the largest B × K values across the batch. With four examples and an average budget of 32, a possible allocation is 16, 24, 40, and 48. The total is still 128. This is an illustrative allocation, not a measured result.'],
 ['What changes at inference', 'During training, an example can gain or lose a slot depending on which other examples are in its batch. The BatchTopK paper uses an estimated fixed threshold at inference, so that an example can be encoded independently. The resulting average number of active features is something to measure, not assume.'],
 ['How to make the comparison fair', 'Use the same backbone, data, and dictionary width. Match the observed average sparsity at inference before comparing reconstruction, ranking fidelity, and intervention effects. If one group of inputs gets more features, check first whether their activations are simply larger overall.']
 ],
 refs: [['BatchTopK Sparse Autoencoders', 'https://arxiv.org/abs/2412.06410']]
},
{
 slug: 'from-dlm-scope-to-recommendation', type: 'Paper notes', num: '03', time: '5 min read', date: '2026-12-08',
 title: 'From DLM-Scope to diffusion recommendation',
 subtitle: 'Finding a feature, changing a prediction, and explaining a denoising process are three different tests.',
 takeaway: 'A feature can change the final ranking without telling us how the denoiser uses it. Inspect intermediate predictions and keep track of what search contributes.',
 tags: ['SAE', 'Diffusion recommendation', 'Feature steering'],
 sections: [
 ['What the two papers study', 'DLM-Scope studies sparse features in discrete diffusion language models. LLaDA-Rec uses discrete diffusion to generate a multi-slot semantic ID for the next item. The original LLaDA-Rec paper does not train an SAE. Reading the papers together suggests how a method might transfer; it does not establish that it has.'],
 ['Why decoding rounds are not enough', 'Early rounds typically have more masked positions. Later rounds can condition on already revealed item codes. If a latent is more active late in decoding, it might respond to the information that has become visible. A plot by round alone cannot establish an effect of timing.'],
 ['Look at what the intervention changes', 'A study might validate a feature label, alter token predictions, or change the final item ranking. These are different outcomes. A language model’s editing result is not evidence about recommendation rankings. And in a recommender, the candidate catalog and search procedure can affect the final ranking even when the change to individual token scores is small.'],
 ['What we can conclude', 'This note compares the papers and outlines questions to ask of a recommender. It does not report a reproduction. Showing that an intervention can change a result also does not establish that the model normally depends on the edited feature.']
 ],
 refs: [['DLM-Scope · ICML 2026', 'https://proceedings.mlr.press/v306/wang26cr.html'], ['LLaDA-Rec · EMNLP 2026', 'https://aclanthology.org/2026.emnlp-main.616/']]
}];
