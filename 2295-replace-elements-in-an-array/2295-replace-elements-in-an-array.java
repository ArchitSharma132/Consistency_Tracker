class Solution {
    public int[] arrayChange(int[] nums, int[][] operations){
        int n=operations.length;
        int m=nums.length;
        int[] ans=Arrays.copyOf(nums,m);;
        Map<Integer, Integer> num=new HashMap<>();
        for(int j=0;j<m;j++){
            num.put(nums[j],j);
        }
        for(int i=0;i<n;i++){
            int oldValue=operations[i][0];
            int newValue=operations[i][1];
            int index=num.get(oldValue);
            ans[index]=newValue;
            num.remove(oldValue);
            num.put(newValue,index);
        }
        return ans;
    }
}