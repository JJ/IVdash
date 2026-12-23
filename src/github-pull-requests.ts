/** Lee un archivo y devuelve, en orden, las URL de pull requests de GitHub que contiene. */
export async function readGithubPullRequestUrls(
  filePath: string,
): Promise<URL[]> {
  const contents = await Bun.file(filePath).text();
  const matches = contents.match(
    /https:\/\/github\.com\/[a-zA-Z0-9-]+\/[a-zA-Z0-9._-]+\/pull\/[1-9][0-9]*(?=$|[\s)"'<>.,;])/g,
  );

  return matches?.map((match) => new URL(match)) ?? [];
}
