import {test,expect,vi} from "vitest";

test("Q17 guest linking preserves identity and blocks account switches during updates",async()=>{
  const user={id:"guest",is_anonymous:true};
  const auth={
    getSession:vi.fn().mockResolvedValue({data:{session:null}}),
    signInAnonymously:vi.fn().mockResolvedValue({data:{user}}),
    getUser:vi.fn().mockResolvedValue({data:{user}}),
    linkIdentity:vi.fn().mockResolvedValue({error:null}),
    signInWithOAuth:vi.fn(),signOut:vi.fn()
  };
  const rpc=vi.fn();
  vi.stubGlobal("window",{location:{origin:"https://example.test"}});
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL","https://example.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY","test");
  vi.doMock("@supabase/supabase-js",()=>({createClient:()=>({auth,rpc})}));
  try{
    const cloud=await import("../../src/lib/db/cloud");
    expect(await cloud.account()).toBeNull();
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
    expect(await cloud.account(true)).toEqual(user);
    auth.getSession.mockResolvedValue({data:{session:{user}}});
    await cloud.google();
    expect(auth.linkIdentity).toHaveBeenCalledWith(expect.objectContaining({provider:"google"}));
    expect(auth.signInWithOAuth).not.toHaveBeenCalled();
    await expect(cloud.logout()).rejects.toThrow(/Link an account/);
    expect(auth.signOut).not.toHaveBeenCalled();
    await expect(cloud.cloudRemove({id:"project",revision:1,kind:"cloud",owner:"different"})).rejects.toThrow(/account changed/);
    expect(rpc).not.toHaveBeenCalled();
  }finally{
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.doUnmock("@supabase/supabase-js");
  }
});
