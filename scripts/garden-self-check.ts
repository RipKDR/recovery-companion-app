// The tree keeps its promises: a leaf a day, none ever moves or goes, and it only gets bigger. Invented numbers only.
import assert from 'node:assert/strict'
import { BASE, LEAVES_IN_A_YEAR, growTree, nearestLeaf, treeScale } from '../src/components/garden/tree.ts'

const full = growTree(LEAVES_IN_A_YEAR)
let before = 0
for (let days = 0; days <= 800; days++) {
  const tree = growTree(days)
  assert.equal(tree.leaves.length, Math.min(days, LEAVES_IN_A_YEAR), `leaves on day ${days}`)
  assert.ok(treeScale(days) >= before, `never shrinks, day ${days}`)
  before = treeScale(days)
  assert.equal(tree.blossoms.length, Math.floor(days / LEAVES_IN_A_YEAR), `a blossom a year, day ${days}`)
}
// Every leaf stays on the same branch, in the same place on the tree, however big the tree gets.
for (const days of [1, 40, 200]) {
  const tree = growTree(days)
  tree.leaves.forEach((leaf, index) => {
    const same = full.leaves[index]
    assert.equal(leaf.clump, same.clump)
    assert.ok(Math.abs((leaf.x - BASE.x) / tree.scale - (same.x - BASE.x)) < 1e-6, `leaf ${index} stays put`)
    assert.ok(leaf.x > 20 && leaf.x < 370 && leaf.y > 60 && leaf.y < BASE.y, `leaf ${index} is in the picture`)
  })
}
const last = full.leaves.at(-1)!
assert.ok(nearestLeaf(full, last.x, last.y + 8), 'a tapped leaf is found')
assert.equal(nearestLeaf(full, 5, 480), undefined, 'bare ground is not a leaf')
console.log('PASS the garden tree only grows, a leaf a day')
