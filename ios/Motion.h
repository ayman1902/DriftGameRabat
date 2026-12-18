#pragma once
#include <math.h>
typedef struct {
    float x,y,z,yaw,pitch,bank,speed,side,steering,throttle,slip,spin,score;
} Motion;

static inline float limit(float x, float a, float b) { return fminf(b,fmaxf(a,x)); }
static inline float follow(float value,float goal,float k,float dt) {
    return value+(goal-value)*(1-expf(-k*dt));
}

// SI units, nose along -Z, positive steering turns left. Fixed 120 Hz.
static inline void driveStep(Motion *p,float dt,float steer,float pedal,int brake,int model) {
    float v=p->speed, speed=fabsf(v), sport=model==6||model==1||model==9;
    float massFactor=model==10?.68f:(model==8?1.2f:1);
    p->steering=follow(p->steering,steer,9,dt);
    p->throttle=follow(p->throttle,pedal,6,dt);
    float drive=p->throttle>0?p->throttle*massFactor*8.7f:(v>0?12:3.7f)*p->throttle;
    if(brake)drive=-limit(v*3,-6,6);
    else if(!pedal)drive-=limit(1.1f*v,-1.25f,1.25f);
    float angle=p->steering*(.038f+.54f/(1+speed*speed*.008f));
    float grip=(brake?.19f:1.f)-sport*.09f;
    float desired=limit(v*tanf(angle)/2.68f,-11/(speed+1),11/(speed+1));
    float yawRate=desired+(brake&&speed>6?1.38f*p->steering:0);
    if(fabsf(p->slip)>.8f&&speed>7)yawRate+=copysignf(.9f,p->slip);
    p->spin=follow(p->spin,yawRate,brake?6:8,dt);
    float delta=p->spin*dt;
    float lateral=p->side*cosf(delta)+v*sinf(delta);
    v=v*cosf(delta)-p->side*sinf(delta);
    p->side=lateral*expf(-grip*dt*9.6f);
    p->speed=limit(v+(drive-.00138f*speed*v)*dt,-9,92);
    p->slip=atan2f(p->side,fmaxf(3,fabsf(p->speed)));
    p->yaw+=delta;
    p->bank=follow(p->bank,-limit(p->speed*p->spin*.005f,-.09f,.09f),7,dt);
    p->pitch=follow(p->pitch,drive*.004f,9,dt);
    p->x+=(-sinf(p->yaw)*p->speed+cosf(p->yaw)*p->side)*dt;
    p->z+=(-cosf(p->yaw)*p->speed-sinf(p->yaw)*p->side)*dt;
    if(speed>7&&fabsf(p->slip)>.21f)p->score+=dt*speed*9*fabsf(p->slip);
}

static inline void flightStep(Motion *p,float dt,float roll,float pull,float pedal,int boost,int model){
    float agility=model==8?1.18f:(model==0?1.08f:((model==7||model==20)?.48f:.8f));
    p->throttle=limit(p->throttle+pedal*.53f*dt,0,1);
    p->bank=follow(p->bank,roll*1.34f,4*agility,dt);
    float authority=limit((p->speed-32)/66,0,1);
    float stall=1-limit((p->speed-42)/31,0,1);
    p->pitch=limit(p->pitch+(pull*.66f*authority*agility-stall*.54f-.095f*p->pitch)*dt,-1.38f,1.38f);
    p->yaw+=sinf(p->bank)*agility*authority*dt*limit(58/fmaxf(52,p->speed),.18f,.72f);
    float thrust=26*p->throttle+(boost?19:0);
    float drag=3+.00039f*p->speed*p->speed+6*fabsf(pull)+4*fabsf(p->bank);
    p->speed=limit(p->speed+dt*(thrust-drag-9.81f*sinf(p->pitch)),24,360);
    float path=cosf(p->pitch)*p->speed*dt;
    p->x-=sinf(p->yaw)*path;p->z-=cosf(p->yaw)*path;
    p->y+=sinf(p->pitch)*p->speed*dt;
}
