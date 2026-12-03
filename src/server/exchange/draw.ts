function randomIndex(size: number) {
  const sample = new Uint32Array(1);
  const range = 2 ** 32;
  const threshold = range - (range % size);
  do crypto.getRandomValues(sample);
  while (sample[0] >= threshold);
  return sample[0] % size;
}

/** A uniformly sampled derangement; rejection excludes only self-matches. */
export function makeDraw(ids: string[]) {
  for (let attempt = 0; attempt < 128; attempt++) {
    const recipients = [...ids];
    for (let index = recipients.length - 1; index > 0; index--) {
      const choice = randomIndex(index + 1);
      [recipients[index], recipients[choice]] = [recipients[choice], recipients[index]];
    }
    if (recipients.every((recipient, index) => recipient !== ids[index]))
      return JSON.stringify(
        Object.fromEntries(ids.map((giver, index) => [giver, recipients[index]])),
      );
  }
  throw new Error("Could not draw names");
}
