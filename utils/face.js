// Euclidean distance between two descriptor vectors
export function euclideanDistance(a, b) {
    if (!a || !b || a.length !== b.length) return Infinity;
    let sum = 0;
    for (let i = 0; i < a.length; i++) {
      const d = a[i] - b[i];
      sum += d * d;
    }
    return Math.sqrt(sum);
  }
  
  // Find best match under a threshold
  export function findBestMatch(targetDescriptor, candidates, threshold = 0.6) {
    let best = null;
    let bestDistance = Infinity;
  
    for (const c of candidates) {
      if (!c.faceDescriptor) continue;
      let desc;
      try {
        desc = JSON.parse(c.faceDescriptor);
      } catch {
        continue;
      }
      const dist = euclideanDistance(targetDescriptor, desc);
      if (dist < bestDistance) {
        bestDistance = dist;
        best = c;
      }
    }
  
    if (best && bestDistance <= threshold) {
      return { match: best, distance: bestDistance };
    }
    return { match: null, distance: bestDistance };
  }
  