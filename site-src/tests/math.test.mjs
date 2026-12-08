import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import config from '../astro.config.mjs';

const renderer = await config.markdown.processor.createRenderer({ syntaxHighlight: false });

test('site Markdown pipeline renders inline and display math while preserving title extraction and images', async () => {
  const result = await renderer.render('# 公式笔记\n\n行内 $y=f_\\theta(x)$。\n\n## 推导\n\n$$\nh=f_\\theta^{(l)}(x)\n$$\n\n![配图](./attachment/1.webp)\n\n代码 `$x$` 与价格 \\$5 保留原样。', { fileURL: new URL('./fixtures/math.md', import.meta.url) });
  assert.equal((result.code.match(/class="katex"/g) || []).length, 2);
  assert.equal((result.code.match(/class="katex-display"/g) || []).length, 1);
  assert.equal((result.code.match(/<math[ >]/g) || []).length, 2);
  assert.doesNotMatch(result.code, /katex-error|<h1/);
  assert.match(result.code, /<code>\$x\$<\/code>/);
  assert.match(result.code, /价格 \$5/);
  assert.equal(result.metadata.headings[0].text, '推导');
  assert.deepEqual(result.metadata.localImagePaths, ['./attachment/1.webp']);
});

test('SAE equations with primes, indices, operators and long loss functions render without errors', async () => {
  const equations = [
    "z'_j=z_j+\\alpha",
    "\\hat h=\\operatorname{SAE}_{dec}(z)",
    "a_j(u,t)=\\operatorname{SAE}_j(h_{u,t})",
    "h'_t=b_{\\mathrm{dec}}+W_{\\mathrm{dec}}z'",
    "R_u^{original} \\quad \\text{与} \\quad R_u^{steered}",
    "\\mathcal L= \\mathcal L_{\\mathrm{recon}} +\\lambda_1\\mathcal L_{\\mathrm{sparse}} +\\lambda_2\\mathcal L_{\\mathrm{pred}}",
  ];
  for (const equation of equations) {
    assert.doesNotThrow(() => katex.renderToString(equation, { displayMode: true, throwOnError: true, strict: 'error' }));
  }
  const result = await renderer.render(equations.map(equation => '$$\n' + equation + '\n$$').join('\n\n'));
  assert.equal((result.code.match(/class="katex"/g) || []).length, equations.length);
  assert.equal((result.code.match(/class="katex-display"/g) || []).length, equations.length);
  assert.doesNotMatch(result.code, /katex-error|language-math|math-inline|math-display/);
});
