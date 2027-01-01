export default function AuthFields({
  idPrefix,
  withName = false,
  defaultName,
  passwordAutoComplete,
}: {
  idPrefix: string;
  withName?: boolean;
  defaultName?: string;
  passwordAutoComplete: "current-password" | "new-password";
}) {
  const label = "mb-1.5 block text-sm text-[#c4c4c4]";

  return (
    <div className="space-y-3">
      {withName && (
        <div>
          <label htmlFor={`${idPrefix}-name`} className={label}>
            Name
          </label>
          <input
            id={`${idPrefix}-name`}
            name="name"
            required
            minLength={2}
            maxLength={40}
            autoComplete="name"
            defaultValue={defaultName}
            className="field"
          />
        </div>
      )}
      <div>
        <label htmlFor={`${idPrefix}-email`} className={label}>
          Email
        </label>
        <input
          id={`${idPrefix}-email`}
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="field"
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-password`} className={label}>
          Password
        </label>
        <input
          id={`${idPrefix}-password`}
          type="password"
          name="password"
          required
          minLength={8}
          autoComplete={passwordAutoComplete}
          placeholder="At least 8 characters"
          className="field"
        />
      </div>
    </div>
  );
}
