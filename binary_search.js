function binarySearchIteratif(data, target, counter) {
  let low = 0;
  let high = data.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (counter) counter.langkah++;

    const nilai = data[mid].ratingKey;
    if (nilai === target) {
      return mid;
    } else if (nilai < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}

function binarySearchRekursif(data, target, low, high, counter) {
  if (low > high) {
    return -1;
  }

  const mid = Math.floor((low + high) / 2);
  if (counter) counter.langkah++;

  const nilai = data[mid].ratingKey;
  if (nilai === target) {
    return mid;
  } else if (nilai < target) {
    return binarySearchRekursif(data, target, mid + 1, high, counter);
  } else {
    return binarySearchRekursif(data, target, low, mid - 1, counter);
  }
}

function lowerBoundIteratif(data, target) {
  let low = 0, high = data.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (data[mid].ratingKey < target) low = mid + 1;
    else high = mid;
  }
  return low;
}

function upperBoundIteratif(data, target) {
  let low = 0, high = data.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (data[mid].ratingKey <= target) low = mid + 1;
    else high = mid;
  }
  return low;
}

function lowerBoundRekursif(data, target, low, high) {
  if (low >= high) return low;
  const mid = Math.floor((low + high) / 2);
  if (data[mid].ratingKey < target) return lowerBoundRekursif(data, target, mid + 1, high);
  return lowerBoundRekursif(data, target, low, mid);
}

function upperBoundRekursif(data, target, low, high) {
  if (low >= high) return low;
  const mid = Math.floor((low + high) / 2);
  if (data[mid].ratingKey <= target) return upperBoundRekursif(data, target, mid + 1, high);
  return upperBoundRekursif(data, target, low, mid);
}

function cariSemuaDenganRating(data, target, metode) {
  if (metode === "rekursif") {
    return [lowerBoundRekursif(data, target, 0, data.length),
            upperBoundRekursif(data, target, 0, data.length)];
  }
  return [lowerBoundIteratif(data, target), upperBoundIteratif(data, target)];
}
