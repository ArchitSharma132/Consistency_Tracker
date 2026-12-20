class Solution {
    public long subArrayRanges(int[] nums) {
        int n=nums.length;
        long s=0;
        for(int i=0;i<n;i++){
            int maxv=nums[i];
            int minv=nums[i];
            for(int j=i;j<n;j++){
                maxv=Math.max(maxv,nums[j]);
                minv=Math.min(minv,nums[j]);
                s+= (long) maxv-minv;
            }
        }
        return s;
    }
}