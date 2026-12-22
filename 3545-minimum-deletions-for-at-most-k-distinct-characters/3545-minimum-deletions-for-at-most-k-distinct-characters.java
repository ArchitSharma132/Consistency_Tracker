
class Solution {
    public int minDeletion(String s, int k) {
        int n = s.length();
        Map<Character, Integer> values = new HashMap<>();
        for (int i = 0; i < n; i++) {
            char v = s.charAt(i);
            values.put(v, values.getOrDefault(v, 0) + 1);
        }
        int distinct = values.size();
        if (distinct <= k)
            return 0;
        List<Integer> freq = new ArrayList<>(values.values());
        Collections.sort(freq);
        int val = 0;
        int remove = distinct - k;
        for (int i = 0; i < remove; i++) {
            val += freq.get(i);
        }
        return val;
    }
}
