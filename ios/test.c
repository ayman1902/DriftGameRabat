#include "Motion.h"
#include <assert.h>
#include <stdio.h>
int main(void){
    Motion p={0};
    float dt=1.f/120;
    for(int i=0;i<480;i++)driveStep(&p,dt,0,1,0,0);
    assert(p.speed>20&&p.z<-35);
    for(int i=0;i<80;i++)driveStep(&p,dt,1,1,1,0);
    assert(p.score>0&&p.slip>.25f);
    for(int id=0;id<=20;id++){
        Motion a={.y=360,.speed=135,.throttle=.58f},b=a;
        for(int i=0;i<360;i++){
            flightStep(&a,dt,.52f,.16f,0,1,id);
            flightStep(&b,dt,.52f,.16f,0,0,id);
        }
        assert(a.speed>b.speed&&a.y>370&&a.x<0&&a.bank>.5f);
        for(int i=0;i<600;i++)flightStep(&a,dt,0,-.5f,0,0,id);
        assert(a.y<360&&isfinite(a.pitch));
    }
    puts("Native driving, drift score, bank, climb, boost and descent passed");
}
