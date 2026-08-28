import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { instanceToPlain } from "class-transformer";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";

/**
 * Global response interceptor: serializes response-entity instances with
 * `groups: [requestingUser.role]`, which is what drives `@MaskForRoles`
 * fields (see mask-for-roles.decorator.ts) to reveal or mask themselves per
 * request. Runs after guards (so `request.user` is already populated) and
 * after the controller has already built plain-object/array responses or
 * response-entity class instances.
 *
 * Controllers that want masking on a value MUST return an instance of a
 * response-entity class (e.g. `new PersonEntity(person)`), not a bare
 * object literal — `instanceToPlain` only applies decorator metadata to
 * actual class instances.
 */
@Injectable()
export class RoleAwareSerializerInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const role: string | undefined = request.user?.role;

    return next.handle().pipe(map((data) => this.serialize(data, role)));
  }

  private serialize(data: unknown, role?: string): unknown {
    if (data == null || typeof data !== "object") return data;
    if (Array.isArray(data)) return data.map((item) => this.serialize(item, role));
    return instanceToPlain(data, {
      groups: role ? [role] : [],
      excludeExtraneousValues: false,
    });
  }
}
