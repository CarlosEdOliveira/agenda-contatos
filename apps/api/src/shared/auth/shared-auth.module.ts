import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AccessTokenGuard } from './access-token.guard';
import { accessTokenTtlSeconds } from './token-config';

@Global()
@Module({
    imports: [
        JwtModule.registerAsync({
            useFactory: () => ({
                secret: process.env.JWT_ACCESS_SECRET,
                signOptions: { expiresIn: accessTokenTtlSeconds(), algorithm: 'HS256' },
                verifyOptions: { algorithms: ['HS256'] },
            }),
        }),
    ],
    providers: [AccessTokenGuard],
    exports: [JwtModule, AccessTokenGuard],
})
export class SharedAuthModule {}